/** Header behavior: mobile menu toggle. The desktop mega menu is pure CSS (hover / focus-within). */

const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const menu = document.getElementById('rn-mnav');

if (toggle && menu) {
  const setOpen = (open: boolean): void => {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggle.textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () => setOpen(menu.hidden));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  // Leaving the mobile breakpoint: reset so the menu isn't stuck open.
  window.matchMedia('(min-width: 1061px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });
}
