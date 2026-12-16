/** Homepage "What are you shipping?" guide: swaps the recommendation panel. */
const title = document.getElementById('router-title');
const text = document.getElementById('router-text');
const img = document.getElementById('router-img') as HTMLImageElement | null;

if (title && text) {
  const buttons = document.querySelectorAll<HTMLButtonElement>('.rn-tool');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => {
        b.setAttribute('aria-pressed', 'false');
        b.classList.remove('rn-on');
      });
      btn.setAttribute('aria-pressed', 'true');
      btn.classList.add('rn-on');
      title.textContent = btn.dataset.rec ?? '';
      text.textContent = btn.dataset.why ?? '';
      if (img && btn.dataset.img) {
        img.src = btn.dataset.img;
        img.alt = btn.dataset.imgAlt ?? '';
      }
    });
  });
}
