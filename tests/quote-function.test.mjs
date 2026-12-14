/**
 * End-to-end tests of the quote handler with fetch mocked: Turnstile
 * verification outcomes, missing configuration, delivery failure, rate
 * limiting via a fake KV, and the happy path.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { handleQuoteRequest } from '../worker/quote.ts';

const realFetch = globalThis.fetch;
let turnstileOk = true;
let resendStatus = 200;
let resendCalls = [];

beforeEach(() => {
  turnstileOk = true;
  resendStatus = 200;
  resendCalls = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('turnstile')) {
      return new Response(JSON.stringify({ success: turnstileOk }), { status: 200 });
    }
    if (u.includes('resend')) {
      resendCalls.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ id: 'email_1' }), { status: resendStatus });
    }
    return realFetch(url, init);
  };
});

function makeKV() {
  const store = new Map();
  return {
    async get(key) {
      return store.get(key) ?? null;
    },
    async put(key, value) {
      store.set(key, value);
    },
    _store: store,
  };
}

const ENV = {
  TURNSTILE_SECRET_KEY: 'sec',
  RESEND_API_KEY: 'rk',
  SALES_EMAIL: 'sales@example.com',
  QUOTES_FROM_EMAIL: 'quotes@example.com',
};

function makeRequest(body, method = 'POST') {
  return new Request('https://example.com/api/quote', {
    method,
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

function validBody(overrides = {}) {
  return {
    name: 'Ada Buyer',
    email: 'ada@example.com',
    country: 'Germany',
    consent: 'yes',
    website: '',
    startedAt: String(Date.now() - 60_000),
    turnstileToken: 'tok',
    productType: 'Air Column Bags',
    message: 'Price please.',
    ...overrides,
  };
}

const run = (body, env = ENV, method = 'POST') =>
  handleQuoteRequest(makeRequest(body, method), env);

test('happy path delivers email and returns ok', async () => {
  const res = await run(validBody());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(resendCalls.length, 1);
  assert.equal(resendCalls[0].to[0], 'sales@example.com');
  assert.equal(resendCalls[0].reply_to, 'ada@example.com');
  assert.match(resendCalls[0].text, /Ada Buyer/);
});

test('non-POST is rejected 405', async () => {
  const res = await run(undefined, ENV, 'GET');
  assert.equal(res.status, 405);
});

test('turnstile failure returns 403 and sends nothing', async () => {
  turnstileOk = false;
  const res = await run(validBody());
  assert.equal(res.status, 403);
  assert.equal(resendCalls.length, 0);
});

test('missing configuration fails loudly with 500', async () => {
  const res = await run(validBody(), { ...ENV, RESEND_API_KEY: undefined });
  assert.equal(res.status, 500);
  const body = await res.json();
  assert.match(body.error, /contact us/i);
});

test('delivery failure returns 502 (client shows fallback), never silent', async () => {
  resendStatus = 500;
  const res = await run(validBody());
  assert.equal(res.status, 502);
  const body = await res.json();
  assert.ok(body.error);
});

test('rate limit blocks the 6th submission from one IP', async () => {
  const kv = makeKV();
  const env = { ...ENV, RATE_LIMIT: kv };
  for (let i = 0; i < 5; i++) {
    const res = await run(validBody({ message: `m${i}` }), env);
    assert.equal(res.status, 200, `submission ${i + 1}`);
  }
  const res = await run(validBody({ message: 'm6' }), env);
  assert.equal(res.status, 429);
});

test('duplicate submission is suppressed but acknowledged', async () => {
  const kv = makeKV();
  const env = { ...ENV, RATE_LIMIT: kv };
  await run(validBody(), env);
  const res = await run(validBody(), env);
  assert.equal(res.status, 200); // acknowledged
  assert.equal(resendCalls.length, 1); // but only one email sent
});

test('validation failure returns 400 before any external call', async () => {
  const res = await run(validBody({ email: 'bad' }));
  assert.equal(res.status, 400);
  assert.equal(resendCalls.length, 0);
});

// ---- Regression tests from the 2026-11-16 full-site audit ----

test('retry after a delivery failure is delivered, not suppressed as a duplicate', async () => {
  const kv = makeKV();
  const env = { ...ENV, RATE_LIMIT: kv };
  resendStatus = 500;
  const first = await run(validBody(), env);
  assert.equal(first.status, 502);
  resendStatus = 200;
  const retry = await run(validBody(), env);
  assert.equal(retry.status, 200);
  assert.equal(resendCalls.length, 2, 'the retry must reach Resend');
});

test('a different quote from the same buyer with an empty message is not a duplicate', async () => {
  const kv = makeKV();
  const env = { ...ENV, RATE_LIMIT: kv };
  await run(validBody({ message: '', productType: 'Air Column Bags' }), env);
  const res = await run(validBody({ message: '', productType: 'Air Cushion Film' }), env);
  assert.equal(res.status, 200);
  assert.equal(resendCalls.length, 2, 'both distinct requests must be delivered');
});

test('duplicates and failed deliveries do not consume rate-limit quota', async () => {
  const kv = makeKV();
  const env = { ...ENV, RATE_LIMIT: kv };
  resendStatus = 500;
  for (let i = 0; i < 5; i++) await run(validBody({ message: `fail${i}` }), env);
  resendStatus = 200;
  const res = await run(validBody({ message: 'after outage' }), env);
  assert.equal(res.status, 200, 'an outage must not lock the buyer out');
});

test('KV errors fail open: the lead is still delivered', async () => {
  const broken = {
    async get() { throw new Error('kv down'); },
    async put() { throw new Error('kv down'); },
  };
  const res = await run(validBody(), { ...ENV, RATE_LIMIT: broken });
  assert.equal(res.status, 200);
  assert.equal(resendCalls.length, 1);
});

test('a client clock running ahead of the server is accepted', async () => {
  const res = await run(validBody({ startedAt: String(Date.now() + 5 * 60_000) }));
  assert.equal(res.status, 200);
});

test('a JSON null body returns a structured 400, not an exception', async () => {
  const res = await handleQuoteRequest(
    new Request('https://example.com/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'null',
    }),
    ENV
  );
  assert.equal(res.status, 400);
  assert.ok((await res.json()).error);
});

test('a Turnstile network failure returns a structured 403, not an exception', async () => {
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('turnstile')) throw new TypeError('network down');
    resendCalls.push(JSON.parse(init.body));
    return new Response('{}', { status: 200 });
  };
  const res = await run(validBody());
  assert.equal(res.status, 403);
  assert.ok((await res.json()).error);
  assert.equal(resendCalls.length, 0);
});

test('405 response advertises the allowed method', async () => {
  const res = await run(undefined, ENV, 'GET');
  assert.equal(res.headers.get('Allow'), 'POST');
});

test('KV keys are keyed hashes: not a plain SHA-256 of the IP, and secret-dependent', async () => {
  const { createHash } = await import('node:crypto');
  const plainIpHash = createHash('sha256').update('1.2.3.4').digest('hex');
  const kvA = makeKV();
  const kvB = makeKV();
  await run(validBody(), { ...ENV, RATE_LIMIT: kvA });
  await run(validBody(), { ...ENV, TURNSTILE_SECRET_KEY: 'other-secret', RATE_LIMIT: kvB });
  const keysA = [...kvA._store.keys()];
  const keysB = [...kvB._store.keys()];
  assert.equal(keysA.length, 2);
  assert.ok(keysA.every((k) => !k.includes(plainIpHash)), 'IP stored as an unkeyed hash (brute-forceable)');
  assert.ok(keysA.every((k) => !k.includes('ada@example.com')));
  assert.ok(keysA.every((k) => !keysB.includes(k)), 'hash does not depend on the server secret');
});

test('cross-origin POST is rejected', async () => {
  const req = new Request('https://example.com/api/quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify(validBody()),
  });
  const res = await handleQuoteRequest(req, ENV);
  assert.equal(res.status, 403);
  assert.equal(resendCalls.length, 0);
});

test('non-JSON content type is rejected', async () => {
  const req = new Request('https://example.com/api/quote', { method: 'POST', body: 'x' });
  assert.equal((await handleQuoteRequest(req, ENV)).status, 415);
});
