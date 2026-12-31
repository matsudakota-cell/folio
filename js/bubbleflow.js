const $ = id => document.getElementById(id);
const IMG = 'images/bubbleflow/';
const nav = $('nav');
window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 40), { passive: true });

// Swap a picture once the next one is ready, so nothing flashes
function swap(img, name, alt) {
  const src = `${IMG}${name}.webp`;
  img.dataset.want = src;
  if (alt !== undefined) img.alt = alt;
  if (img.getAttribute('src') === src) return;
  const next = new Image();
  next.onload = () => { if (img.dataset.want === src) img.src = src; };
  next.src = src;
}

/* ============================================================
   LOOPS: run only while on screen, stop with the pause button,
   and start paused when the visitor has asked for less motion.
   ============================================================ */
const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function loop(button, area, ms, step) {
  let paused = lessMotion.matches;
  let seen = false;
  let timer;
  const show = () => {
    button.classList.toggle('is-paused', paused);
    button.querySelector('span').textContent = paused ? 'Play' : 'Pause';
    button.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} ${button.dataset.what}`);
  };
  // ms can be a function, for loops that hold some steps longer than others
  const run = () => {
    clearTimeout(timer);
    if (!paused && seen) timer = setTimeout(() => { step(); run(); }, typeof ms === 'function' ? ms() : ms);
  };
  const set = (value) => { paused = value; show(); run(); };
  button.addEventListener('click', () => { if (paused) step(); set(!paused); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.2 }).observe(area);
  lessMotion.addEventListener('change', e => { if (e.matches) set(true); });
  show();
  return { stop: () => set(true) };
}

// Hero phone: each step is a screen, and the CSS moves everything between them.
// The timings follow the "Hero phone" component in Figma.
{
  const steps = [['welcome', 2000], ['setup', 2600], ['text', 2900], ['library', 2000], ['page', 1900],
    ['scene', 3200], ['speech', 2600], ['thought', 2800], ['library', 1300]];
  const phone = $('heroPhone');
  let at = 0;
  loop($('heroLoop'), phone, () => steps[at][1], () => {
    at = (at + 1) % steps.length;
    if (!at) phone.classList.add('has-looped');
    phone.dataset.step = steps[at][0];
  });
}

/* ---------- One sound at a time ---------- */
const audio = new Audio();
audio.preload = 'auto';
const clip = name => `audio/bubbleflow/${name}.mp3`;
let releaseSound = () => {};
function takeSound(release) { releaseSound(); releaseSound = release; }

/* ---------- 07 Kinds of line ---------- */
{
  const ALT = {
    caption: 'The reader showing the ferry panel. A Caption label sits above “Harrow Pier. An hour past dusk.”',
    scene: 'The same panel. A Narrator label sits above the picture description.',
    speech: 'Juno’s panel. Her portrait sits above “Pike? The harbour light’s out.”, and a tail points up to the picture.',
    thought: 'A close-up of Juno. Two small circles lead to “Juno, thinking” and “Then who’s signalling us?”',
    guess: 'Juno’s panel with a question mark, the name Speaker 1, and buttons reading “It’s Juno” and “Someone else”.',
  };
  const CLIP = { caption: 'p1-a', scene: 'p1-b', speech: 'p2-b', thought: 'p4-b', guess: 'p2-b' };
  const keys = Object.keys(ALT);
  const buttons = [...document.querySelectorAll('[data-voice]')];
  const bubbles = [...document.querySelectorAll('.bf-bub')];
  const hear = $('hear');
  let at = 0;
  const show = (i) => {
    at = i;
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    bubbles.forEach((b, n) => b.classList.toggle('on', n === i));
    swap($('voiceImg'), keys[i], ALT[keys[i]]);
  };
  const cycle = loop($('voiceLoop'), $('voiceImg'), 4000, () => show((at + 1) % keys.length));
  const quiet = () => { hear.textContent = 'Hear this line'; audio.onended = audio.onerror = null; };
  buttons.forEach((b, i) => b.addEventListener('click', () => { cycle.stop(); show(i); }));
  hear.addEventListener('click', () => {
    if (hear.textContent === 'Stop') { audio.pause(); quiet(); return; }
    cycle.stop();
    takeSound(quiet);
    audio.onended = quiet;
    audio.onerror = quiet;
    audio.src = clip(CLIP[keys[at]]);
    hear.textContent = 'Stop';
    audio.play().catch(() => {});
  });
  show(0);
}

/* ---------- 08 Settings beside the comic ---------- */
{
  // Each option: label, settings screen, comic screen, what changed
  const TOPICS = {
    size: ['Text size', 'set-text', [
      ['Standard', 'size-1', 'r-size-1', 'The line fits on one row under the panel.'],
      ['Large', 'size-2', 'r-size-2', 'The line is larger and wraps to two rows.'],
      ['Largest', 'size-3', 'r-size-3', 'The line is much larger, and the panel shrinks to make room.']]],
    font: ['Reading font', 'set-text', [
      ['Atkinson', 'size-2', 'r-size-2', 'The line is set in Atkinson Hyperlegible.'],
      ['Lexend', 'font-lexend', 'r-font-lexend', 'The line is set in Lexend, which is wider.'],
      ['Andika', 'font-andika', 'r-font-andika', 'The line is set in Andika, with simple letter shapes.']]],
    colours: ['Colours', 'set-colours', [
      ['Night', 'col-night', 'r-size-1', 'White words on dark blue.'],
      ['Paper', 'col-paper', 'r-col-paper', 'Black words on white.'],
      ['Cream', 'col-cream', 'r-col-cream', 'Dark words on cream.'],
      ['Contrast', 'col-contrast', 'r-col-contrast', 'White words on black, with outlined buttons.']]],
    aloud: ['Read aloud', 'set-voices', [
      ['Everything', 'aloud-all', 'r-aloud-all', 'The narrator describes the picture first.'],
      ['Words only', 'aloud-words', 'r-size-1', 'Only Juno’s line is read.'],
      ['Off', 'aloud-off', 'r-aloud-off', 'The words are gone, and only Back and Next are left.']]],
    buttons: ['Buttons', 'set-touch', [
      ['Standard', 'btn-1', 'r-size-1', 'Four buttons in a row.'],
      ['Large', 'btn-2', 'r-btn-2', 'The same four buttons, taller.'],
      ['Largest', 'btn-3', 'r-btn-3', 'Pause, Replay, Back and Next fill the screen.']]],
  };
  const keys = Object.keys(TOPICS);
  const buttons = [...document.querySelectorAll('[data-topic]')];
  const [legend, box] = $('opts').children;
  let topic = 0;
  let option = 0;
  let wait;
  const showOption = (i) => {
    clearTimeout(wait);
    option = i;
    const [label, , options] = TOPICS[keys[topic]];
    const [name, screen, comic, what] = options[i];
    box.children[i].firstElementChild.checked = true;
    swap($('setImg'), screen, `The ${label} setting, with ${name} chosen.`);
    swap($('readImg'), comic, `The reader on Juno’s panel. ${what}`);
  };
  const showTopic = (i, viaList) => {
    clearTimeout(wait);
    topic = i;
    const [label, list, options] = TOPICS[keys[i]];
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    legend.textContent = label;
    box.innerHTML = options.map(([name], n) => `<label><input type="radio" name="bf-opt" value="${n}"${n ? '' : ' checked'} /><span>${name}</span></label>`).join('');
    if (!viaList) { showOption(0); return; }
    option = 0;
    swap($('setImg'), list, `The Settings list, with ${label} about to open.`);
    wait = setTimeout(() => showOption(0), 1100);
  };
  const cycle = loop($('setLoop'), $('setImg'), 2800, () => {
    if (option + 1 < TOPICS[keys[topic]][2].length) showOption(option + 1);
    else showTopic((topic + 1) % keys.length, true);
  });
  buttons.forEach((b, i) => b.addEventListener('click', () => { cycle.stop(); showTopic(i); }));
  box.addEventListener('change', (e) => { cycle.stop(); showOption(+e.target.value); });
  showTopic(0);
}

/* ============================================================
   VOICEOVER SIMULATION
   Nothing plays until the visitor presses Play. The transcript is
   real text, so it works without sound, and the page never
   announces lines over a visitor's own screen reader.
   ============================================================ */
{
  const lines = [...document.querySelectorAll('#voLines button')];
  const list = $('voLines');
  const phone = $('vp');
  const playButton = $('voPlay');
  const label = playButton.querySelector('span');
  const screenButton = $('voScreen');
  const status = $('voStatus');
  const PLAY = 'M7 4v16l13-8z';
  const PAUSE = 'M6 4h4v16H6zM14 4h4v16h-4z';
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${d}</svg>`;
  const ICONS = {
    Caption: svg('<path d="M3 4h18v16H3zM7 9h10M7 12h10M7 15h6"/>'),
    Narrator: svg('<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3.2"/>'),
    Juno: `<img src="${IMG}juno.webp" alt="" />`,
    'Juno, thinking': `<img src="${IMG}juno.webp" alt="" />`,
    Pike: `<img src="${IMG}pike.webp" alt="" />`,
  };
  const COLOURS = { cap: '#fff', nar: '#64d2ff', chr: '#ffd60a', tho: '#d38bff' };
  let at = 0;
  let state = 'ready'; // ready, playing, paused, done
  let gap;

  const setState = (next) => {
    state = next;
    label.textContent = { ready: 'Play page four', playing: 'Pause', paused: 'Keep playing', done: 'Play again' }[next];
    playButton.classList.toggle('is-paused', next !== 'playing');
  };

  const draw = (i) => {
    const { panel, kind, focus } = lines[i].dataset;
    // VoiceOver isn't part of the app, so the phone shows the line that comes next
    const onPhone = kind === 'vo' && focus !== 'next'
      ? lines.slice(i).find(l => l.dataset.kind !== 'vo')
      : lines.slice(0, i + 1).reverse().find(l => l.dataset.kind !== 'vo');
    const who = onPhone.dataset.who;
    swap($('vpArt'), `panel-${panel}`);
    $('vpIc').innerHTML = ICONS[who];
    $('vpWho').textContent = who;
    $('vpWho').parentElement.style.color = COLOURS[onPhone.dataset.kind];
    $('vpLine').textContent = onPhone.querySelector('span').textContent;
    const speaking = kind !== 'vo' && state === 'playing';
    $('vpPlay').firstElementChild.setAttribute('d', speaking ? PAUSE : PLAY);
    $('vpPlayT').textContent = speaking ? 'Pause' : 'Play';
    phone.dataset.focus = focus;
  };

  const mark = (i) => {
    lines.forEach((l, n) => (n === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    if (i < 0) return;
    // Scroll the transcript only, never the page
    const row = lines[i].parentElement;
    const top = row.offsetTop - list.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
    list.scrollTo({ top, behavior: lessMotion.matches ? 'auto' : 'smooth' });
  };

  const release = () => {
    clearTimeout(gap);
    audio.pause();
    audio.onended = audio.onerror = null;
    if (state === 'playing') { setState('paused'); draw(at); }
  };

  const playLine = (i) => {
    clearTimeout(gap);
    at = i;
    setState('playing');
    status.textContent = '';
    draw(i);
    mark(i);
    audio.onended = () => {
      if (i + 1 === lines.length) {
        audio.onended = null;
        setState('done');
        draw(i);
        mark(-1);
        return;
      }
      const nextPanel = lines[i + 1].dataset.panel !== lines[i].dataset.panel;
      gap = setTimeout(() => playLine(i + 1), nextPanel ? 900 : 350);
    };
    audio.onerror = () => { release(); status.textContent = 'The sound didn’t load. The full transcript is below.'; };
    audio.src = clip(lines[i].dataset.clip);
    audio.play().catch((e) => { if (e.name === 'NotAllowedError') { release(); status.textContent = 'Your browser blocked the sound. Press play again.'; } });
  };

  const start = (i) => { takeSound(release); playLine(i); };
  playButton.addEventListener('click', () => {
    if (state === 'playing') release();
    else start(state === 'paused' ? at : 0);
  });
  lines.forEach((l, i) => l.addEventListener('click', () => start(i)));
  screenButton.addEventListener('click', () => {
    const off = phone.classList.toggle('is-off');
    screenButton.textContent = off ? 'Turn screen on' : 'Turn screen off';
  });
  setState('ready');
  draw(0);
}

// 04: point at a panel or its lines to match them up
document.querySelectorAll('#script [data-panel]').forEach((el) => {
  const pair = document.querySelector(`.bf-box[data-panel="${el.dataset.panel}"]`);
  el.addEventListener('pointerenter', () => pair.classList.add('on'));
  el.addEventListener('pointerleave', () => pair.classList.remove('on'));
});

// 09: turn the phone
$('turnBtn').addEventListener('click', () => {
  const up = $('turn').classList.toggle('is-up');
  $('turnBtn').textContent = up ? 'Turn it on its side' : 'Turn it upright';
  document.querySelector('.tp').setAttribute('aria-label', up
    ? 'A phone held upright. The first panel sits in the middle, with the narrator’s line below it.'
    : 'A phone on its side. The first panel of page four fills the screen, with the narrator’s line along the bottom.');
});
