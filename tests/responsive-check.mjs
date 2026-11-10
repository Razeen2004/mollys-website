/**
 * Responsive + runtime verification against a running preview server
 * (default http://localhost:4321). For every page and breakpoint:
 *   - no horizontal overflow (scrollWidth <= viewport)
 *   - no console errors / page errors
 * Saves full-page screenshots at 390 and 1280 px to tests/screens/ for
 * manual review. Requires local Chrome.
 *
 *   node tests/responsive-check.mjs
 */
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4321';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = new URL('./screens/', import.meta.url);
mkdirSync(SHOTS, { recursive: true });

const PAGES = [
  '/',
  '/products/',
  '/products/air-column-bags/',
  '/products/air-cushion-film/',
  '/products/void-fill-air-bags/',
  '/products/air-bubble-film/',
  '/products/edge-corner-protection/',
  '/products/air-cushion-machines/',
  '/products/kraft-paper-packaging/',
  '/products/stretch-film-and-tape/',
  '/products/air-column-bags/bottle-protection/',
  '/custom-packaging/',
  '/industries/',
  '/manufacturing/',
  '/about/',
  '/faq/',
  '/request-quote/',
  '/contact/',
  '/privacy-policy/',
  '/terms/',
  '/404.html',
];
const WIDTHS = [360, 390, 768, 1024, 1280, 1600];
const SHOT_WIDTHS = new Set([390, 1280]);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const page = await browser.newPage();

const problems = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') {
    const text = msg.text();
    // Turnstile is intentionally absent/mocked offline; ignore its network noise.
    if (text.includes('challenges.cloudflare.com')) return;
    problems.push(`console error @${page.url()}: ${text}`);
  }
});
page.on('pageerror', (err) => problems.push(`page error @${page.url()}: ${err.message}`));

for (const width of WIDTHS) {
  await page.setViewport({
    width,
    height: 900,
    deviceScaleFactor: 1,
    isMobile: width < 500,
    hasTouch: width < 500,
  });
  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 30000 });
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    if (scrollWidth > width) {
      problems.push(`horizontal overflow ${path} @${width}px: scrollWidth=${scrollWidth}`);
    }
    if (SHOT_WIDTHS.has(width)) {
      const slug = path.replaceAll('/', '_').replace(/^_|_$/g, '') || 'home';
      await page.screenshot({ path: new URL(`${slug}-${width}.png`, SHOTS).pathname.slice(1), fullPage: true });
    }
  }
  console.log(`checked ${PAGES.length} pages @ ${width}px`);
}

await browser.close();

if (problems.length) {
  console.error('\nPROBLEMS:\n' + problems.join('\n'));
  process.exit(1);
}
console.log('\nAll pages clean: no overflow, no console errors.');
