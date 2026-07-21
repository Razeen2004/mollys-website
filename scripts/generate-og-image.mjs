/**
 * Generates public/og/og-default.png (1200×630) — the social sharing image.
 * Composed from the approved dark logo SVG (text already outlined, so no
 * font dependency) on the brand navy with the column-rhythm motif.
 * Run once (or after logo changes): npm run generate:og
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const logoSvg = readFileSync(new URL('../public/brand/shuoyou-logo-horizontal-dark.svg', import.meta.url), 'utf8');

// Strip the XML declaration and embed the logo, scaled and centered.
const logoInner = logoSvg.replace(/<\?xml[^>]*\?>/, '');

const columns = Array.from({ length: 15 }, (_, i) => {
  const x = i * 80 + 10;
  return `<rect x="${x}" y="0" width="52" height="630" fill="rgba(255,255,255,0.035)"/>`;
}).join('');

const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0B2440"/>
      <stop offset="1" stop-color="#16406E"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  ${columns}
  <g transform="translate(280, 215) scale(4.6)">
    <svg width="140" height="44" viewBox="0 0 640 160">${logoInner.replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}</svg>
  </g>
  <rect x="280" y="430" width="640" height="3" rx="1.5" fill="#4FB3C9"/>
</svg>`;

const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } });
const png = resvg.render().asPng();
mkdirSync(new URL('../public/og/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/og/og-default.png', import.meta.url), png);
console.log(`Wrote public/og/og-default.png (${png.length} bytes)`);
