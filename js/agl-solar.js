// Nav shadow on scroll, as on the home page
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// Demo video: opens in a native <dialog>, and loads YouTube only once it is asked for.
// Without JavaScript the link goes to YouTube.
const dialog = document.getElementById('solVideo');
const holder = dialog.querySelector('.sol-video');

document.querySelectorAll('[data-youtube]').forEach(link => {
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1&rel=0&playsinline=1`;
    frame.title = document.getElementById('solVideoTitle').textContent;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    holder.replaceChildren(frame);
    dialog.showModal();
  });
});
dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close(); // click on the backdrop
});
dialog.addEventListener('close', () => holder.replaceChildren()); // stops the video

// Rows of screens scroll sideways on small screens. Let the keyboard reach them only when they do.
const rows = new ResizeObserver(entries => entries.forEach(({ target }) => {
  if (target.scrollWidth > target.clientWidth + 1) target.tabIndex = 0;
  else target.removeAttribute('tabindex');
}));
document.querySelectorAll('.sol-row').forEach(row => rows.observe(row));
