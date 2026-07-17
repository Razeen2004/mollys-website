/**
 * Interactive behavior checks against the preview server: form validation
 * and focus management, homepage router, mobile drawer, dropdown, keyboard
 * navigation, and the form's failure state when the API is absent (astro
 * preview serves static files only — POST /api/quote must surface the
 * failure banner, never a silent drop).
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.PREVIEW_URL ?? 'http://localhost:4321';
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
});
const page = await browser.newPage();
const results = [];
const check = (name, ok, detail = '') =>
  results.push(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`) && ok;

let failures = 0;
const expect = (name, ok, detail) => {
  if (!check(name, ok, detail)) failures++;
};

// ---------- Quote form: validation + focus ----------
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${BASE}/request-quote/`, { waitUntil: 'networkidle2' });

// Submit empty → inline errors, focus moves to first invalid field.
await page.click('[data-submit]');
const invalidCount = await page.$$eval('.field.invalid', (els) => els.length);
expect('empty submit marks required fields invalid', invalidCount >= 3, `${invalidCount} fields`);
const focused = await page.evaluate(() => document.activeElement?.id ?? '');
expect('focus moves to first invalid field', focused === 'q-name', `focused=${focused}`);
const ariaInvalid = await page.$eval('#q-name', (el) => el.getAttribute('aria-invalid'));
expect('aria-invalid set on invalid field', ariaInvalid === 'true');

// Bad email format is caught client-side.
await page.type('#q-name', 'Test Buyer');
await page.type('#q-email', 'not-an-email');
await page.type('#q-country', 'Germany');
await page.click('#q-consent');
await page.click('[data-submit]');
const emailInvalid = await page.$eval('#q-email', (el) => el.getAttribute('aria-invalid'));
expect('invalid email rejected client-side', emailInvalid === 'true');

// Error clears as the user types.
await page.click('#q-email', { clickCount: 3 });
await page.type('#q-email', 'buyer@example.com');
const emailFieldInvalid = await page.$eval('#q-email', (el) =>
  el.closest('.field')?.classList.contains('invalid')
);
expect('error state clears on input', emailFieldInvalid === false);

// Full valid submit against static preview (no function) → failure banner
// with fallback guidance, and the button re-enables. Never a silent drop.
await page.evaluate(() => {
  // Turnstile test key may not have auto-passed yet in headless; stub the
  // token getter so the client sends and the (absent) API responds 4xx/5xx.
  window.turnstile = {
    getResponse: () => 'stub-token',
    reset: () => {},
    render: () => 'w1',
  };
});
await page.click('[data-submit]');
await page.waitForFunction(
  () => document.querySelector('[data-failure]')?.classList.contains('show'),
  { timeout: 10000 }
);
expect('delivery failure surfaces error banner (no silent discard)', true);
const bannerFocused = await page.evaluate(
  () => document.activeElement === document.querySelector('[data-failure]')
);
expect('focus moves to failure banner', bannerFocused);
const btnEnabled = await page.$eval('[data-submit]', (el) => !el.disabled);
expect('submit button re-enabled after failure', btnEnabled);
const bannerHasFallback = await page.$eval('[data-failure]', (el) =>
  el.textContent.includes('contact')
);
expect('failure banner offers direct-contact fallback', bannerHasFallback);

// ?product= pre-selects the product type.
await page.goto(`${BASE}/request-quote/?product=Air%20Column%20Bags`, {
  waitUntil: 'networkidle2',
});
const preselected = await page.$eval('[data-product-select]', (el) => el.value);
expect('?product= pre-selects product type', preselected === 'Air Column Bags', preselected);

// ---------- Homepage router ----------
await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
await page.click('.route-btn');
const answerShown = await page.$eval('#router-answer', (el) => el.classList.contains('show'));
const answerText = await page.$eval('#router-title', (el) => el.textContent);
expect('router shows recommendation', answerShown && answerText.includes('Air Column Bags'), answerText);
const pressed = await page.$eval('.route-btn', (el) => el.getAttribute('aria-pressed'));
expect('router tile aria-pressed updates', pressed === 'true');

// ---------- Desktop dropdown + keyboard ----------
await page.keyboard.press('Escape');
const dropBtn = await page.$('.nav-drop > button');
await dropBtn.click();
let dropOpen = await page.$eval('.nav-drop-menu', (el) => el.classList.contains('open'));
expect('products dropdown opens', dropOpen);
await page.keyboard.press('Escape');
dropOpen = await page.$eval('.nav-drop-menu', (el) => el.classList.contains('open'));
expect('dropdown closes on Escape', !dropOpen);

// Skip link is first tab stop.
await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
await page.keyboard.press('Tab');
const firstFocus = await page.evaluate(() => document.activeElement?.className ?? '');
expect('skip link is first tab stop', firstFocus.includes('skip-link'), firstFocus);

// ---------- Mobile drawer ----------
await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
await page.click('.nav-toggle');
const drawerOpen = await page.$eval('#drawer', (el) => el.classList.contains('open'));
expect('mobile drawer opens', drawerOpen);
const closeFocused = await page.evaluate(
  () => document.activeElement?.classList.contains('close') ?? false
);
expect('focus moves into drawer on open', closeFocused);
await page.keyboard.press('Escape');
const drawerClosed = await page.$eval('#drawer', (el) => !el.classList.contains('open'));
expect('drawer closes on Escape', drawerClosed);
const toggleRefocused = await page.evaluate(
  () => document.activeElement?.classList.contains('nav-toggle') ?? false
);
expect('focus returns to toggle on close', toggleRefocused);

// Sticky bar present on mobile.
const stickyVisible = await page.$eval('.sticky-bar', (el) => getComputedStyle(el).display !== 'none');
expect('sticky mobile CTA bar visible', stickyVisible);

await browser.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} FAILURES` : '\nAll interaction checks passed.');
process.exit(failures ? 1 : 0);
