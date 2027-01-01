/* ============================================================
   ACCOUNTS VISIONING: the looping diagrams
   Timings come from the Figma timeline. Each loop runs only while it is
   on screen, can be paused, and starts paused on its finished state when
   the visitor has asked for less motion. Loads before case-study.js, which
   fires "case-unlocked" once the page has been decrypted.
   ============================================================ */
document.addEventListener('case-unlocked', () => {
  const LOOP = 7; // seconds
  const OUT = 'ease-out', IN_OUT = 'ease-in-out';

  // steps: [second, styles, easing to the next step]
  function timeline(el, steps, loop = LOOP) {
    const frames = steps.map(([t, css, easing = 'linear']) => ({ offset: t / loop, easing, ...css }));
    if (steps[0][0] > 0) frames.unshift({ ...frames[0], offset: 0 });
    if (steps.at(-1)[0] < loop) frames.push({ ...frames.at(-1), offset: 1 });
    return el.animate(frames, { duration: loop * 1000, iterations: Infinity });
  }

  const build = {
    // The old menu dims, its items travel to their new homes, then the two areas appear
    ia(root) {
      const stage = root.querySelector('.av-ia');
      const list = [];
      // Measured before anything moves, so the items land correctly at any screen size
      const box = stage.getBoundingClientRect();
      stage.querySelectorAll('[data-to]').forEach(old => {
        const a = old.getBoundingClientRect();
        const b = stage.querySelector(`[data-home="${old.dataset.to}"]`).getBoundingClientRect();
        const ghost = old.cloneNode(true);
        ghost.classList.add('av-ghost');
        Object.assign(ghost.style, { left: `${b.left - box.left}px`, top: `${b.top - box.top}px`, width: `${b.width}px` });
        stage.append(ghost);
        const t = Number(old.dataset.go);
        const start = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
        list.push(timeline(ghost, [
          [t - 0.01, { opacity: 0, transform: start }],
          [t, { opacity: 1, transform: start }, IN_OUT],
          [t + 1.1, { opacity: 1, transform: 'none' }, OUT],
          [t + 1.5, { opacity: 0, transform: 'none' }]]));
      });

      const from = stage.querySelector('.av-ia__col--from');
      list.push(timeline(from, [[1, { opacity: 1 }, OUT], [1.6, { opacity: 0.35 }], [6.2, { opacity: 0.35 }, IN_OUT], [6.8, { opacity: 1 }]]));

      const arrow = stage.querySelector('[data-arrow]');
      list.push(timeline(arrow, [
        [0.8, { opacity: 0, transform: 'translateX(-22px)' }, OUT],
        [1.3, { opacity: 1, transform: 'none' }],
        [6.2, { opacity: 1, transform: 'none' }, IN_OUT],
        [6.7, { opacity: 0, transform: 'none' }]]));

      stage.querySelectorAll('[data-in]').forEach(el => {
        const t = Number(el.dataset.in);
        list.push(timeline(el, [
          [t, { opacity: 0, transform: 'translateY(11px)' }, OUT],
          [t + 0.4, { opacity: 1, transform: 'none' }],
          [6.2, { opacity: 1, transform: 'none' }, IN_OUT],
          [6.7, { opacity: 0, transform: 'none' }]]));
      });
      return list;
    },

    // Each project lifts, sends a pulse down, and the foundations it uses respond
    map(root) {
      const list = [];
      root.querySelectorAll('li[data-go]').forEach(li => {
        const t = Number(li.dataset.go);
        list.push(timeline(li.querySelector('.av-map__card'), [
          [t, { transform: 'none' }, OUT],
          [t + 0.25, { transform: 'translateY(-8px)' }, IN_OUT],
          [t + 0.6, { transform: 'none' }]]));
        list.push(timeline(li.querySelector('.av-map__line i'), [
          [t - 0.01, { opacity: 0, top: '0' }],
          [t, { opacity: 1, top: '0' }, IN_OUT],
          [t + 0.7, { opacity: 1, top: 'calc(100% - 12px)' }],
          [t + 0.9, { opacity: 0, top: 'calc(100% - 12px)' }]]));
      });
      root.querySelectorAll('[data-hit]').forEach(chip => {
        list.push(timeline(chip, chip.dataset.hit.split(' ').map(Number).flatMap(t => [
          [t, { transform: 'none' }, OUT],
          [t + 0.15, { transform: 'scale(1.08)' }, IN_OUT],
          [t + 0.4, { transform: 'none' }]])));
      });
      return list;
    },

    // Things I do (Your services) cross-fades to things I have (Wallet), and back
    have(root) {
      const fade = (el, from, to) => timeline(el, [
        [3.6, { opacity: from }, IN_OUT],
        [4, { opacity: to }],
        [7.6, { opacity: to }, IN_OUT],
        [8, { opacity: from }]], 8);
      return [
        fade(root.querySelector('[data-do]'), 1, 0),
        ...[...root.querySelectorAll('[data-have]')].map(el => fade(el, 0, 1)),
      ];
    },

    walk: () => [], // all CSS: see the walkthrough timeline in accounts-visioning.css
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-loop]').forEach(root => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'av-loop__btn';
    root.append(button);

    let wanted = !reduced.matches;
    let visible = false;
    let list = null;
    root.classList.toggle('is-still', !wanted);

    const sync = () => {
      const run = wanted && visible;
      if (run && !list) list = build[root.dataset.loop](root);
      root.classList.toggle('is-running', run);
      (list || []).forEach(a => (run ? a.play() : a.pause()));
    };
    const label = () => {
      button.textContent = wanted ? 'Pause' : 'Play';
      button.setAttribute('aria-label', `${wanted ? 'Pause' : 'Play'} ${root.dataset.what}`);
    };
    button.addEventListener('click', () => {
      wanted = !wanted;
      if (wanted) root.classList.remove('is-still');
      label();
      sync();
    });
    label();

    // A tall diagram may never be 20% visible on a phone, so any overlap with the middle of the screen counts
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { rootMargin: '-20% 0px' }).observe(root);

    // The travel distances change with the layout, so measure again
    if (root.dataset.loop === 'ia') {
      let width = root.offsetWidth;
      new ResizeObserver(() => {
        if (root.offsetWidth === width) return;
        width = root.offsetWidth;
        if (!list) return;
        list.forEach(a => a.cancel());
        root.querySelectorAll('.av-ghost').forEach(g => g.remove());
        list = null;
        sync();
      }).observe(root);
    }
  });

  // Rows that scroll sideways on small screens. Let the keyboard reach them only when they do.
  const rows = new ResizeObserver(entries => entries.forEach(({ target }) => {
    if (target.scrollWidth > target.clientWidth + 1) target.tabIndex = 0;
    else target.removeAttribute('tabindex');
  }));
  document.querySelectorAll('.av-strip').forEach(row => rows.observe(row));
});
