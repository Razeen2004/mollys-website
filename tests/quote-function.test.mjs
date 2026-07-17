/**
 * End-to-end tests of the quote Pages Function with fetch mocked: Turnstile
 * verification outcomes, missing configuration, delivery failure, rate
 * limiting via a fake KV, and the happy path.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/quote.ts';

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
  onRequest({ request: makeRequest(body, method), env, next: async () => new Response(null) });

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
