/**
 * Unit tests for the quote function's pure logic (sanitize, parse, validate,
 * email body). The function file is imported directly — Node 20+ strips the
 * TypeScript types at load time.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitize,
  parseSubmission,
  validateSubmission,
  buildEmailText,
} from '../worker/quote.ts';

const now = 1_000_000_000_000;

function validRaw(overrides = {}) {
  return {
    name: 'Ada Buyer',
    company: 'Import GmbH',
    email: 'ada@example.com',
    phone: '+49 170 000000',
    country: 'Germany',
    productType: 'Air Column Bags',
    productProtected: '750 ml wine bottles',
    dimensions: '30 x 8 x 8 cm',
    quantity: '3000 pcs / month',
    deliveryDate: '2026-09-01',
    destination: 'Hamburg',
    printing: '',
    message: 'Please send a price.',
    consent: 'yes',
    website: '',
    startedAt: String(now - 60_000),
    turnstileToken: 'tok_abc',
    ...overrides,
  };
}

test('sanitize strips control characters and caps length', () => {
  assert.equal(sanitize('a\u0000b\u001fc', 100), 'a b c');
  assert.equal(sanitize('x'.repeat(50), 10).length, 10);
  assert.equal(sanitize(12345, 10), '');
  assert.equal(sanitize('  padded  ', 100), 'padded');
});

test('sanitize keeps newlines only when asked', () => {
  assert.equal(sanitize('line1\nline2', 100), 'line1 line2');
  assert.equal(sanitize('line1\nline2', 100, true), 'line1\nline2');
});

test('valid submission passes', () => {
  const s = parseSubmission(validRaw());
  assert.equal(validateSubmission(s, now), null);
});

test('missing required fields are rejected with specific messages', () => {
  assert.match(validateSubmission(parseSubmission(validRaw({ name: '' })), now), /name/i);
  assert.match(validateSubmission(parseSubmission(validRaw({ email: 'nope' })), now), /email/i);
  assert.match(validateSubmission(parseSubmission(validRaw({ country: '' })), now), /country/i);
  assert.match(validateSubmission(parseSubmission(validRaw({ consent: '' })), now), /confirm/i);
});

test('honeypot and too-fast submissions are rejected opaquely', () => {
  const hp = validateSubmission(parseSubmission(validRaw({ website: 'http://spam' })), now);
  assert.match(hp, /could not be verified/i);
  const fast = validateSubmission(
    parseSubmission(validRaw({ startedAt: String(now - 500) })),
    now
  );
  assert.match(fast, /could not be verified/i);
  // Opaque: the spam rejection must not name the honeypot or the timer.
  assert.doesNotMatch(hp, /honeypot|bot|spam/i);
});

test('missing turnstile token is rejected', () => {
  const s = parseSubmission(validRaw({ turnstileToken: '' }));
  assert.match(validateSubmission(s, now), /spam-protection/i);
});

test('parseSubmission enforces field length limits', () => {
  const s = parseSubmission(validRaw({ message: 'm'.repeat(10_000) }));
  assert.equal(s.message.length, 5000);
});

test('email body contains submitted values and skips empty fields', () => {
  const s = parseSubmission(validRaw({ printing: '' }));
  const text = buildEmailText(s, 'testid42');
  assert.match(text, /Ada Buyer/);
  assert.match(text, /Germany/);
  assert.match(text, /testid42/);
  assert.doesNotMatch(text, /Printing requirements/);
});

test('email body includes weight and sample request when provided', () => {
  const s = parseSubmission(validRaw({ weight: '1.2 kg per unit', sampleRequest: 'yes' }));
  const text = buildEmailText(s, 'testid43');
  assert.match(text, /Product weight: 1.2 kg per unit/);
  assert.match(text, /Sample requested: Yes/);
});

test('email body omits weight and sample rows when absent', () => {
  const s = parseSubmission(validRaw());
  const text = buildEmailText(s, 'testid44');
  assert.doesNotMatch(text, /Product weight/);
  assert.doesNotMatch(text, /Sample requested/);
});

test('sample request only reads as yes for the literal checkbox value', () => {
  const s = parseSubmission(validRaw({ sampleRequest: 'YES please' }));
  const text = buildEmailText(s, 'testid45');
  assert.doesNotMatch(text, /Sample requested/);
});

test('email body neutralizes header-injection-style input', () => {
  const s = parseSubmission(
    validRaw({ name: 'Eve\r\nBcc: everyone@example.com' })
  );
  // CR/LF are control chars → replaced by spaces during sanitize.
  assert.doesNotMatch(s.name, /[\r\n]/);
});

test('sanitize never leaves half an emoji at the length cap', () => {
  const out = sanitize('ab\u{1F4E6}', 3); // the cap falls inside the emoji's surrogate pair
  assert.equal(out, 'ab');
});
