// Nav shadow on scroll, as on the home page
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

/* ============================================================
   UNLOCK: the page, images and videos are AES-encrypted files.
   The password never leaves the browser; it only derives the key.
   ============================================================ */
const SLUG = document.getElementById('main').dataset.case || 'ask-service-victoria';
const BASE = `protected/${SLUG}/`;
const STORE = SLUG === 'ask-service-victoria' ? 'case-key' : `case-key-${SLUG}`;
const lock = document.getElementById('lock');
const form = document.getElementById('lockForm');
const input = document.getElementById('lockInput');
const status = document.getElementById('lockStatus');
const page = document.getElementById('case');
const toBytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

const load = async (name, as) => {
  const res = await fetch(BASE + name, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Could not load ${name}`);
  return res[as]();
};
let metaPromise;
const getMeta = () => (metaPromise ??= load('meta.json', 'json').catch(e => { metaPromise = null; throw e; }));

async function deriveKey(password, meta) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.trim().normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: toBytes(meta.salt), iterations: meta.iterations }, base, 256);
}

// Resolves false when the key is wrong; throws when files can't be loaded
async function unlock(rawKey, meta) {
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
  const decrypt = data => crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
  const encrypted = await load('page.bin', 'arrayBuffer');
  let content;
  try {
    content = JSON.parse(new TextDecoder().decode(await decrypt(encrypted)));
  } catch { return false; }

  const urls = {};
  const getUrl = i => (urls[i] ??= load(`${i}.bin`, 'arrayBuffer').then(decrypt)
    .then(data => URL.createObjectURL(new Blob([data], { type: content.types[i] })))
    .catch(e => { delete urls[i]; throw e; }));

  // Saved for this tab only, so a refresh doesn't ask again
  try { sessionStorage.setItem(STORE, JSON.stringify([meta.salt, btoa(String.fromCharCode(...new Uint8Array(rawKey)))])); } catch {}

  page.innerHTML = content.html;
  // Without a src, browsers lay an image out as its alt text. Hold its real size until it is decrypted.
  page.querySelectorAll('img[data-src]').forEach(img => {
    const w = img.getAttribute('width');
    const h = img.getAttribute('height');
    if (w && h) {
      img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`)}`;
    }
  });
  // Licensed fonts are encrypted too. Wait for them, so the page doesn't shift once it is showing, but not for long.
  const fonts = [...page.querySelectorAll('[data-font]')].map(async el => {
    const face = new FontFace(el.dataset.family, `url(${await getUrl(el.dataset.font)})`, { weight: el.dataset.weight });
    document.fonts.add(await face.load());
  });
  await Promise.race([Promise.allSettled(fonts), new Promise(done => setTimeout(done, 3000))]);
  page.hidden = false;
  lock.remove();

  // Images inside [data-together] load as a set: an animation moves them, so they can't be relied on to come into view
  const show = img => getUrl(img.dataset.src).then(url => { img.src = url; }).catch(() => {});
  const seen = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    seen.unobserve(target);
    if (target.dataset.src) show(target);
    else target.querySelectorAll('img[data-src]').forEach(show);
  }), { rootMargin: '1500px' });
  page.querySelectorAll('img[data-src]').forEach(img => seen.observe(img.closest('[data-together]') || img));
  setUpVideos(getUrl);
  document.dispatchEvent(new Event('case-unlocked')); // page scripts start here
  return true;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  status.textContent = 'Checking…';
  try {
    const meta = await getMeta();
    if (await unlock(await deriveKey(input.value, meta), meta)) {
      window.scrollTo(0, 0);
      document.getElementById('main').focus({ preventScroll: true });
      return;
    }
    status.textContent = 'That password didn’t work. Check it and try again.';
    input.select();
  } catch {
    status.textContent = 'Something went wrong loading the case study. Please try again.';
  }
  button.disabled = false;
});

(async () => {
  try {
    const [salt, key] = JSON.parse(sessionStorage.getItem(STORE)) || [];
    if (!key) return;
    const meta = await getMeta();
    if (meta.salt === salt) await unlock(toBytes(key), meta);
  } catch {}
})();

/* ============================================================
   DEMO VIDEOS: native <dialog> handles focus trap, Escape and focus return
   ============================================================ */
function setUpVideos(getUrl) {
  const dialog = document.getElementById('csVideo');
  const video = dialog.querySelector('video');
  let current = 0; // ignores a slow load once another video has been opened

  const reset = () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  };

  page.querySelectorAll('[data-video]').forEach(button => {
    button.addEventListener('click', async () => {
      const title = document.getElementById('csVideoTitle');
      title.textContent = button.dataset.title;
      document.getElementById('csVideoDesc').textContent = button.dataset.desc;
      const request = ++current;
      reset();
      dialog.showModal();
      try {
        const url = await getUrl(button.dataset.video);
        if (!dialog.open || request !== current) return;
        video.src = url;
        video.play().catch(() => {}); // controls stay available if autoplay is blocked
      } catch {
        if (request === current) title.textContent = 'The video could not be loaded. Please try again.';
      }
    });
  });

  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // click on the backdrop
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open) reset(); // the event can arrive after the next video has opened
  });
}
