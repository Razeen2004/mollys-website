/** Homepage "What are you shipping?" router. */
const answer = document.getElementById('router-answer');
const title = document.getElementById('router-title');
const text = document.getElementById('router-text');

if (answer && title && text) {
  document.querySelectorAll<HTMLButtonElement>('.route-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document
        .querySelectorAll('.route-btn')
        .forEach((b) => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      title.textContent = btn.dataset.rec ?? '';
      text.textContent = btn.dataset.why ?? '';
      answer.classList.add('show');
    });
  });
}
