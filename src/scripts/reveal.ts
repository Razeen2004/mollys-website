/**
 * Scroll-reveal animation. Progressive enhancement: elements are only hidden by this script,
 * and only when they start below the fold, so content is never blank without JS or for
 * visitors who prefer reduced motion. Uses IntersectionObserver; delays are set through the
 * CSSOM (allowed by the CSP, unlike inline style attributes).
 */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduce && 'IntersectionObserver' in window) {
  // Leaf items: animated individually, staggered within their parent.
  const LEAVES = [
    '.rn-ben > div',
    '.rn-tool',
    '.rn-pc',
    '.rn-step',
    '.rn-ind > div',
    '.card',
    '.industry-card',
    '.steps li',
    '.faq-item',
  ].join(',');
  // Blocks: animated as a whole, only if they contain no leaf.
  const BLOCKS = [
    '.rn-split > *',
    '.rn-rec',
    '.rn-ft-split > *',
    '.section .wrap > *',
    '.two-col > *',
    '.quote-band .wrap > *',
  ].join(',');

  const targets = new Set<HTMLElement>();
  document.querySelectorAll<HTMLElement>(LEAVES).forEach((el) => targets.add(el));
  document.querySelectorAll<HTMLElement>(BLOCKS).forEach((el) => {
    if (el.closest('[hidden]')) return;
    if (el.querySelector(LEAVES)) return; // its leaves animate instead
    if (el.parentElement?.closest(LEAVES)) return;
    targets.add(el);
  });

  const viewport = window.innerHeight;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        el.classList.add('rn-in-view');
        io.unobserve(el);
        // Hand the element back to its normal styles (hover transitions etc.) once it has faded in.
        el.addEventListener(
          'transitionend',
          (e) => {
            if (e.target !== el || e.propertyName !== 'opacity') return;
            el.removeAttribute('data-rv');
            el.classList.remove('rn-in-view');
            el.style.transitionDelay = '';
          },
          { once: false }
        );
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );

  const siblingIndex = new Map<Element, number>();
  targets.forEach((el) => {
    // Already on screen at load: leave visible (the hero has its own entry animation).
    if (el.getBoundingClientRect().top < viewport * 0.92) return;
    const parent = el.parentElement;
    const i = parent ? (siblingIndex.get(parent) ?? 0) : 0;
    if (parent) siblingIndex.set(parent, i + 1);
    el.dataset.rv = '';
    el.style.transitionDelay = `${Math.min(i, 5) * 80}ms`;
    io.observe(el);
  });
}

export {};
