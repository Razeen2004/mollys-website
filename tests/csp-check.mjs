/**
 * Production-CSP check. `_headers` only applies on Cloudflare, so `astro dev`
 * and the other tests never see the Content-Security-Policy — a violation there
 * silently breaks styling or scripts on the live site only.
 *
 * This serves the built dist/ twice on localhost — once with the exact CSP
 * from dist/_headers, once without — and for every page at 390 and 1280 px:
 *   - fails on any CSP violation (securitypolicyviolation events)
 *   - fails if any element's computed style differs between the two servers,
 *     i.e. proves the CSP changes nothing about how the site looks
 * Third-party requests (Turnstile) are blocked in both so runs are identical.
 * Requires local Chrome. Run after `npm run build`:  npm run test:csp
 */
import http from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import puppeteer from 'puppeteer-core';

const DIST = resolve(import.meta.dirname, '../dist');
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PAGES = [
  '/', '/products/', '/products/air-column-bags/', '/products/air-cushion-film/',
  '/products/void-fill-air-bags/', '/products/air-bubble-film/', '/products/edge-corner-protection/',
  '/products/air-cushion-machines/', '/products/kraft-paper-packaging/', '/products/stretch-film-and-tape/',
  '/products/air-column-bags/bottle-protection/', '/custom-packaging/', '/industries/', '/manufacturing/',
  '/about/', '/faq/', '/request-quote/', '/contact/', '/privacy-policy/', '/terms/', '/404.html',
];
const WIDTHS = [390, 1280];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon',
};

if (!existsSync(join(DIST, '_headers'))) {
  console.error('dist/_headers missing — run `npm run build` first.');
  process.exit(1);
}
const CSP = readFileSync(join(DIST, '_headers'), 'utf8').match(/Content-Security-Policy:\s*(.+)/)?.[1].trim();
if (!CSP) {
  console.error('No Content-Security-Policy found in dist/_headers.');
  process.exit(1);
}

function serve(withCsp) {
  const server = http.createServer((req, res) => {
    let file = join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (file !== DIST && !file.startsWith(DIST + sep)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    let status = 200;
    if (!existsSync(file)) [file, status] = [join(DIST, '404.html'), 404];
    const headers = { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' };
    if (withCsp) headers['Content-Security-Policy'] = CSP;
    res.writeHead(status, headers);
    createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

async function openPage(browser, width) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900 });
  // Entry animations make computed opacity/transform time-dependent; freeze them so the diff is deterministic.
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setRequestInterception(true);
  page.on('request', (req) => (new URL(req.url()).hostname === '127.0.0.1' ? req.continue() : req.abort()));
  await page.evaluateOnNewDocument(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      window.__cspViolations.push(`${e.effectiveDirective}: ${e.blockedURI || 'inline'} (${e.sourceFile || 'document'}:${e.lineNumber})`)
    );
  });
  return page;
}

/** One string per element (plus ::before/::after) describing its full computed style. */
const snapshot = () => {
  const out = [];
  // Sorted: Chrome enumerates custom properties in no stable order.
  const describe = (cs) => {
    const decls = [];
    for (let i = 0; i < cs.length; i++) decls.push(`${cs[i]}:${cs.getPropertyValue(cs[i])};`);
    return decls.sort().join('');
  };
  document.querySelectorAll('body *').forEach((el, i) => {
    const tag = `${i}:${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.classList.length ? '.' + [...el.classList].join('.') : ''}`;
    out.push([tag, describe(getComputedStyle(el))]);
    for (const pseudo of ['::before', '::after']) {
      const ps = getComputedStyle(el, pseudo);
      if (ps.content !== 'none' && ps.content !== 'normal') out.push([tag + pseudo, describe(ps)]);
    }
  });
  return out;
};

async function load(page, url) {
  await page.goto(url, { waitUntil: 'networkidle0' });
  // Load lazy images first, or their size depends on load timing, not on the CSP.
  await page.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager'));
    await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r)))));
    await document.fonts.ready;
  });
  return page.evaluate(snapshot);
}

const [withCsp, withoutCsp] = await Promise.all([serve(true), serve(false)]);
const base = (s) => `http://127.0.0.1:${s.address().port}`;
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
let failures = 0;
let checks = 0;

try {
  for (const width of WIDTHS) {
    const [a, b] = await Promise.all([openPage(browser, width), openPage(browser, width)]);
    for (const path of PAGES) {
      const [styled, plain] = await Promise.all([load(a, base(withCsp) + path), load(b, base(withoutCsp) + path)]);
      const label = `${path} @${width}`;

      const violations = await a.evaluate(() => window.__cspViolations);
      if (violations.length) {
        failures++;
        console.error(`  ✗ ${label}: ${violations.length} CSP violation(s)`);
        for (const v of [...new Set(violations)].slice(0, 5)) console.error(`      ${v}`);
      } else checks++;

      if (styled.length !== plain.length) {
        failures++;
        console.error(`  ✗ ${label}: element count differs with CSP (${styled.length} vs ${plain.length})`);
        continue;
      }
      const diff = styled.findIndex(([, s], i) => s !== plain[i][1]);
      if (diff !== -1) {
        failures++;
        const [tag, s1] = styled[diff];
        const s2 = plain[diff][1];
        let at = 0;
        while (s1[at] === s2[at]) at++;
        const from = s1.lastIndexOf(';', at) + 1;
        console.error(`  ✗ ${label}: computed style differs under CSP at ${tag}`);
        console.error(`      CSP:    ${s1.slice(from, s1.indexOf(';', at) + 1 || undefined)}`);
        console.error(`      no CSP: ${s2.slice(from, s2.indexOf(';', at) + 1 || undefined)}`);
      } else checks++;
    }
    await Promise.all([a.close(), b.close()]);
  }
} finally {
  await browser.close();
  withCsp.close();
  withoutCsp.close();
}

console.log(`\n${checks} checks passed, ${failures} failures (${PAGES.length} pages × ${WIDTHS.length} widths).`);
process.exit(failures ? 1 : 0);
