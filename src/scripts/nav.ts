/** Header navigation behavior: mobile drawer + products dropdown. No dependencies. */

function initDrawer(): void {
  const toggle = document.querySelector<HTMLButtonElement>('.nav-toggle');
  const drawer = document.getElementById('drawer');
  if (!toggle || !drawer) return;

  // The drawer ships with `hidden` so it is fully inert without JS.
  drawer.removeAttribute('hidden');

  const closeBtn = drawer.querySelector<HTMLButtonElement>('.close');
  const scrim = drawer.querySelector<HTMLElement>('.scrim');

  const open = (): void => {
    drawer.classList.add('open');
    toggle.setAttribute('aria-expanded', 'true');
    closeBtn?.focus();
  };
  const close = (): void => {
    drawer.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  };

  toggle.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  scrim?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) close();
  });
}

function initDropdowns(): void {
  document.querySelectorAll<HTMLElement>('.nav-drop').forEach((drop) => {
    const btn = drop.querySelector<HTMLButtonElement>('button');
    const menu = drop.querySelector<HTMLElement>('.nav-drop-menu');
    if (!btn || !menu) return;

    const close = (): void => {
      menu.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    };

    btn.addEventListener('click', () => {
      const isOpen = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
    document.addEventListener('click', (e) => {
      if (!drop.contains(e.target as Node)) close();
    });
    drop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        close();
        btn.focus();
      }
    });
  });
}

initDrawer();
initDropdowns();
