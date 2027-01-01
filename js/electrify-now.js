// Nav shadow on scroll, as on the home page
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

/* ============================================================
   DEMOS
   Each one is a silent, looping screen recording. The captions follow the
   video (data-t is when each starts), and clicking one jumps to it.
   Without JavaScript the videos keep the browser's own controls.
   ============================================================ */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.en-demo').forEach(demo => {
  const video = demo.querySelector('video');
  const toggle = demo.querySelector('.en-play');
  const steps = [...demo.querySelectorAll('.en-steps button')];
  const cards = [...demo.querySelectorAll('.en-live-card')]; // floating cards beside the phone
  const starts = steps.map(s => Number(s.dataset.t));
  let wanted = !reduced.matches; // whether the visitor wants it playing
  let visible = false;

  video.controls = false;
  toggle.hidden = false;

  function sync() {
    // Scrolling past while it loads also rejects play(); only a blocked autoplay should turn it off
    if (wanted && visible) video.play().catch(err => {
      if (err.name === 'NotAllowedError') { wanted = false; label(); }
    });
    else video.pause();
  }
  function label() {
    toggle.textContent = wanted ? 'Pause demo' : 'Play demo';
  }
  function follow() {
    const t = video.currentTime;
    const now = starts.findLastIndex(s => t >= s);
    steps.forEach((step, i) => {
      if (i === now) {
        const end = starts[i + 1] ?? (video.duration || starts[i] + 1);
        step.setAttribute('aria-current', 'step');
        step.style.setProperty('--p', Math.min(1, (t - starts[i]) / (end - starts[i])));
      } else {
        step.removeAttribute('aria-current');
        step.style.removeProperty('--p');
      }
    });
    cards.forEach(card => card.classList.toggle('is-off', t < card.dataset.in || t > card.dataset.out));
    if (!video.paused) requestAnimationFrame(follow);
  }

  toggle.addEventListener('click', () => { wanted = !wanted; label(); sync(); });
  steps.forEach((step, i) => step.addEventListener('click', () => {
    const seek = () => { video.currentTime = starts[i] + 0.35; };
    if (video.readyState) seek();
    else { video.addEventListener('loadedmetadata', seek, { once: true }); video.load(); }
  }));
  video.addEventListener('play', () => { demo.classList.add('is-live'); follow(); });
  video.addEventListener('seeked', () => { demo.classList.add('is-live'); follow(); });
  label();

  // Load and play only while on screen
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { threshold: 0.25 }).observe(video);
});

// Rows that scroll sideways on small screens. Let the keyboard reach them only when they do.
const rows = new ResizeObserver(entries => entries.forEach(({ target }) => {
  if (target.scrollWidth > target.clientWidth + 1) target.tabIndex = 0;
  else target.removeAttribute('tabindex');
}));
document.querySelectorAll('.en-scroll, .en-flow').forEach(row => rows.observe(row));
