// Nav scroll effect
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const behindMenu = document.querySelectorAll('.nav__logo, main, .footer');
function setMenu(open) {
  navLinks.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
  behindMenu.forEach(el => { el.inert = open; }); // keep focus inside the full-screen menu
}
navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    if (navLinks.classList.contains('open')) setMenu(false);
  });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) {
    setMenu(false);
    navToggle.focus();
  }
});
window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => {
  if (e.matches && navLinks.classList.contains('open')) setMenu(false);
});

// Pause / play the company marquee
const marqueeToggle = document.getElementById('marqueeToggle');
marqueeToggle.addEventListener('click', () => {
  const paused = marqueeToggle.closest('.marquee').classList.toggle('is-paused');
  marqueeToggle.setAttribute('aria-label', paused ? 'Play company list animation' : 'Pause company list animation');
});

// Active section highlighting in nav.
// Watches a thin band ~40% down the viewport rather than a % of each section,
// so tall sections (e.g. Experience on a short screen) still hand over correctly.
const sections = document.querySelectorAll('section[id]');
const navAnchors = document.querySelectorAll('.nav__links a[href^="#"]');

function setActiveNav(id) {
  navAnchors.forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
  });
}

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) setActiveNav(entry.target.id);
  });
}, { rootMargin: '-40% 0px -59% 0px', threshold: 0 });

sections.forEach(s => sectionObserver.observe(s));

// The last section may be too short to reach the band: highlight it at page bottom
window.addEventListener('scroll', () => {
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    setActiveNav(sections[sections.length - 1].id);
  }
}, { passive: true });

// "More work" toggle for non-featured projects
const moreWork = document.getElementById('moreWork');
const moreWorkToggle = document.getElementById('moreWorkToggle');
function setMoreWork(open) {
  moreWork.hidden = !open;
  moreWorkToggle.setAttribute('aria-expanded', open);
  moreWorkToggle.textContent = open ? 'Show less' : `More work (${moreWork.children.length})`;
}
moreWorkToggle.addEventListener('click', () => {
  setMoreWork(moreWork.hidden);
});

// Scroll reveal with stagger (30-50ms per item per skill recommendation)
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add('visible'), i * 40);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// "Hi!" sticker: hover shows the avatar on mouse devices (CSS). Each click tries
// his patience a little more, until he walks off and the shih tzu covers for him.
const hiSticker = document.getElementById('hiSticker');
if (hiSticker) {
  const say = document.getElementById('hiSay');
  const avatar = hiSticker.querySelector('.hero__sticker-avatar');
  const dog = hiSticker.querySelector('.hero__sticker-dog');
  const LINES = ['', 'Hi!', 'Hi again', 'Yes?', 'Ok, stop', 'STOP', '...', "He's busy"];
  const FACES = { 2: 'images/avatar-2.svg', 3: 'images/avatar-3.svg', 4: 'images/avatar-4.svg', 5: 'images/avatar-5.svg' };
  const DOG = 'images/dog-hair.svg';
  const DOG_BLINK = 'images/dog-hair-blink.svg';
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  let step = 0;
  let busy = false;
  let calmDown;

  // Fetch the other faces the first time someone shows interest
  const preload = () => [...Object.values(FACES), DOG_BLINK].forEach(src => { new Image().src = src; });
  ['pointerenter', 'focus', 'click'].forEach(type => hiSticker.addEventListener(type, preload, { once: true }));

  const show = (n) => {
    step = n;
    clearTimeout(calmDown);
    say.textContent = LINES[n] || '';
    if (n) hiSticker.dataset.step = n;
    else delete hiSticker.dataset.step;
    // While he is out of the circle (6 onwards) his face doesn't need changing
    if (n < 6) avatar.src = FACES[n] || 'images/avatar.svg';
    if (n) calmDown = setTimeout(() => show(0), n === 7 ? 6000 : 4000);
  };

  hiSticker.addEventListener('click', async () => {
    if (busy) return;
    if (step < 7) {
      show(step + 1);
      // Let the empty circle land, and let her finish rising
      const hold = { 6: 1000, 7: 1500 }[step];
      if (hold) {
        busy = true;
        await pause(hold);
        busy = false;
      }
      return;
    }
    // One blink, then she sinks and he comes back as if nothing happened
    busy = true;
    show(8);
    dog.src = DOG_BLINK;
    await pause(220);
    dog.src = DOG;
    await pause(450);
    show(9);
    await pause(500);
    avatar.src = 'images/avatar.svg';
    show(1);
    busy = false;
  });
}

// Profile window: yellow minimises, green wobbles, and red closes it on a dog
// who would have liked some privacy. The window always comes back by itself.
const profileCard = document.getElementById('profileCard');
if (profileCard) {
  const oops = document.getElementById('oops');
  const oopsStatus = document.getElementById('oopsStatus');
  const body = document.getElementById('profileBody');
  const minimise = profileCard.querySelector('[data-win="minimise"]');
  const closeBtn = profileCard.querySelector('[data-win="close"]');
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  const setMinimised = (on) => {
    profileCard.classList.toggle('is-min', on);
    minimise.setAttribute('aria-expanded', !on);
    minimise.setAttribute('aria-label', on ? 'Restore profile window' : 'Minimise profile window');
    body.inert = on;
  };

  const closeWindow = async () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hadFocus = profileCard.contains(document.activeElement);
    setMinimised(false);
    profileCard.classList.remove('is-wobbling');
    profileCard.inert = true;
    if (!calm) {
      profileCard.classList.add('is-closing');
      await wait(280);
    }
    profileCard.classList.remove('is-closing');
    profileCard.classList.add('is-closed');
    if (!calm) {
      oops.dataset.phase = 'busy';
      await wait(1300);
      oops.dataset.phase = 'drop';
      await wait(650);
    }
    oops.dataset.phase = 'shock';
    oopsStatus.textContent = 'Behind the window, a pixel shih tzu is caught mid-poop and looks shocked. The window is coming back.';
    await wait(calm ? 2200 : 3000); // long enough for the jump and a few shaky breaths
    if (!calm) {
      oops.dataset.phase = 'pop';
      await wait(400);
      // The window grows back out of the poop
      const card = profileCard.getBoundingClientRect();
      const poop = oops.querySelector('.oops__poop').getBoundingClientRect();
      profileCard.style.transformOrigin =
        `${poop.left + poop.width / 2 - card.left}px ${poop.top + poop.height / 2 - card.top}px`;
      profileCard.classList.replace('is-closed', 'is-opening');
      await wait(550);
    }
    delete oops.dataset.phase;
    profileCard.classList.remove('is-closed', 'is-opening');
    profileCard.style.transformOrigin = '';
    profileCard.inert = false;
    oopsStatus.textContent = '';
    // Hand focus back unless the visitor has moved on
    if (hadFocus && document.activeElement === document.body) closeBtn.focus({ preventScroll: true });
  };

  closeBtn.addEventListener('click', closeWindow);
  minimise.addEventListener('click', () => setMinimised(!profileCard.classList.contains('is-min')));
  profileCard.querySelector('[data-win="wobble"]').addEventListener('click', () => {
    profileCard.classList.remove('is-wobbling');
    void profileCard.offsetWidth; // restart the animation on repeat clicks
    profileCard.classList.add('is-wobbling');
  });
  profileCard.addEventListener('animationend', (e) => {
    if (e.animationName === 'win-wobble') profileCard.classList.remove('is-wobbling');
  });
}
