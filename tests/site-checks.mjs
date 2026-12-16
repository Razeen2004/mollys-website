/**
 * Post-build site checks over dist/: internal links, assets, metadata,
 * structured data, accessibility basics, sitemap, robots. Run after
 * `npm run build`:  npm run test:site
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseHTML } from 'linkedom';

const DIST = resolve(import.meta.dirname, '../dist');
let failures = 0;
let checks = 0;

function fail(page, message) {
  failures++;
  console.error(`  ✗ [${page}] ${message}`);
}
function ok() {
  checks++;
}

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) yield* htmlFiles(p);
    else if (entry.endsWith('.html')) yield p;
  }
}

if (!existsSync(DIST)) {
  console.error('dist/ missing — run `npm run build` first.');
  process.exit(1);
}

const pages = [...htmlFiles(DIST)];
console.log(`Checking ${pages.length} pages…`);

const seenTitles = new Map();
const seenDescriptions = new Map();

for (const file of pages) {
  const rel = file.slice(DIST.length).replaceAll('\\', '/');
  const html = readFileSync(file, 'utf8');
  const { document } = parseHTML(html);
  const is404 = rel === '/404.html';

  // ---- Metadata ----
  const title = document.querySelector('title')?.textContent?.trim();
  if (!title) fail(rel, 'missing <title>');
  else {
    if (seenTitles.has(title) && !is404) fail(rel, `duplicate title (also on ${seenTitles.get(title)})`);
    seenTitles.set(title, rel);
    ok();
  }
  const desc = document.querySelector('meta[name="description"]')?.getAttribute('content');
  if (!desc) fail(rel, 'missing meta description');
  else {
    if (desc.length > 160) fail(rel, `meta description too long (${desc.length})`);
    if (seenDescriptions.has(desc) && !is404) fail(rel, `duplicate description (also on ${seenDescriptions.get(desc)})`);
    seenDescriptions.set(desc, rel);
    ok();
  }
  const hasCanonical = Boolean(document.querySelector('link[rel="canonical"]'));
  if (is404 ? hasCanonical : !hasCanonical) fail(rel, is404 ? '404 must not declare a canonical' : 'missing canonical');
  else ok();
  if (!document.querySelector('meta[property="og:title"]')) fail(rel, 'missing og:title');
  else ok();
  if (!document.querySelector('meta[property="og:image"]')) fail(rel, 'missing og:image');
  else ok();

  // ---- Accessibility basics ----
  const isZh = rel.startsWith('/zh/');
  if (document.documentElement.getAttribute('lang') !== (isZh ? 'zh-CN' : 'en')) fail(rel, 'missing/wrong lang attribute');
  else ok();
  // ---- Language alternates: every indexable page links to its counterpart, which must exist ----
  if (!is404) {
    const alt = document.querySelector(`link[rel="alternate"][hreflang="${isZh ? 'en' : 'zh-CN'}"]`);
    const self = document.querySelector(`link[rel="alternate"][hreflang="${isZh ? 'zh-CN' : 'en'}"]`);
    if (!alt || !self) fail(rel, 'missing hreflang alternates');
    else {
      const path = new URL(alt.getAttribute('href')).pathname;
      if (!existsSync(join(DIST, path, 'index.html'))) fail(rel, `hreflang target not built: ${path}`);
      else ok();
    }
    if (!document.querySelector('a.rn-lang')) fail(rel, 'missing language switcher');
    else ok();
  }
  const h1s = document.querySelectorAll('h1');
  if (h1s.length !== 1) fail(rel, `expected exactly one <h1>, found ${h1s.length}`);
  else ok();
  if (!document.querySelector('.skip-link')) fail(rel, 'missing skip link');
  else ok();
  if (!document.querySelector('main#main')) fail(rel, 'missing main landmark');
  else ok();
  for (const img of document.querySelectorAll('img')) {
    if (img.getAttribute('alt') === null) fail(rel, `img without alt: ${img.getAttribute('src')}`);
    else ok();
  }
  for (const input of document.querySelectorAll('input:not([type=hidden]), select, textarea')) {
    const id = input.getAttribute('id');
    const inHoneypot = input.closest('.hp-field');
    if (!id || (!document.querySelector(`label[for="${id}"]`) && !inHoneypot && !input.closest('label'))) {
      if (!inHoneypot) fail(rel, `form control without label: ${input.getAttribute('name')}`);
    } else ok();
  }

  // ---- Structured data parses ----
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent);
      const types = JSON.stringify(data);
      if (types.includes('"offers"')) fail(rel, 'Product schema must not include offers (no public pricing)');
      if (types.includes('aggregateRating')) fail(rel, 'schema must not include invented ratings');
      ok();
    } catch {
      fail(rel, 'invalid JSON-LD');
    }
  }

  // ---- Nothing the production CSP would block (see public/_headers) ----
  // style-src 'self' blocks style="" attributes and inline <style>; script-src
  // blocks inline scripts and on* handlers. These only fail on Cloudflare, never
  // in `astro dev`, so they must be caught here. tests/csp-check.mjs covers it in a browser.
  const styled = document.querySelectorAll('[style]');
  if (styled.length) fail(rel, `${styled.length} style="" attribute(s) — blocked by CSP; use a class (first: <${styled[0].tagName.toLowerCase()}>)`);
  else ok();
  if (document.querySelector('style')) fail(rel, 'inline <style> tag — blocked by CSP');
  else ok();
  for (const s of document.querySelectorAll('script:not([src])')) {
    if (s.getAttribute('type') !== 'application/ld+json') fail(rel, 'inline <script> — blocked by CSP');
  }
  const handler = [...document.querySelectorAll('*')].find((el) => [...el.attributes].some((a) => /^on/i.test(a.name)));
  if (handler) fail(rel, `inline event handler on <${handler.tagName.toLowerCase()}> — blocked by CSP`);
  else ok();

  // ---- No template leakage ----
  if (/\bundefined\b/.test(document.body?.textContent ?? '') || html.includes('[object Object]')) {
    fail(rel, 'template leakage ("undefined"/"[object Object]") in output');
  } else ok();

  // ---- Internal links & assets resolve ----
  const hrefs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
  const assets = [
    ...[...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href')),
    ...[...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')),
    ...[...document.querySelectorAll('img[src]')].map((i) => i.getAttribute('src')),
  ];
  for (const href of [...hrefs, ...assets]) {
    if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) continue;
    const clean = href.split('#')[0].split('?')[0];
    if (!clean || clean === '/') continue;
    if (clean.startsWith('/api/')) continue; // function route, not a static file
    const target = join(DIST, clean);
    const candidates = [target, join(target, 'index.html'), `${target}.html`];
    if (!candidates.some((c) => existsSync(c))) fail(rel, `broken internal link/asset: ${href}`);
    else ok();
  }
}

// ---- Site-level files ----
for (const required of ['sitemap-index.xml', 'robots.txt', '404.html', '_headers', 'og/og-default.png', 'favicon.svg']) {
  if (!existsSync(join(DIST, required))) fail('site', `missing ${required}`);
  else ok();
}

// Sitemap URLs must use the configured site and trailing slashes.
const sitemapIndex = readFileSync(join(DIST, 'sitemap-index.xml'), 'utf8');
const sitemapFile = sitemapIndex.match(/<loc>([^<]+)<\/loc>/)?.[1];
if (sitemapFile) {
  const sm = readFileSync(join(DIST, sitemapFile.split('/').pop()), 'utf8');
  const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urls.length < 15) fail('sitemap', `only ${urls.length} URLs`);
  for (const u of urls) {
    if (!u.endsWith('/')) fail('sitemap', `URL without trailing slash: ${u}`);
    if (u.includes('/privacy-policy/') || u.includes('/terms/')) fail('sitemap', `legal page in sitemap: ${u}`);
  }
  ok();
} else {
  fail('sitemap', 'sitemap-index has no <loc>');
}

console.log(`\n${checks} checks passed, ${failures} failures.`);
process.exit(failures ? 1 : 0);
