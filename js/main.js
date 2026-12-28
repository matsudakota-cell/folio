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

// The last section may be too short to reach the band — highlight it at page bottom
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

// "Hi!" sticker — hover shows the avatar on mouse devices (CSS);
// tap / Enter toggles it so touch and keyboard users get it too.
const hiSticker = document.getElementById('hiSticker');
if (hiSticker) {
  hiSticker.addEventListener('click', (e) => {
    // Mouse users already get it on hover; a click there shouldn't latch it on.
    if (e.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) return;
    const on = hiSticker.classList.toggle('is-on');
    hiSticker.setAttribute('aria-pressed', on);
  });
}
