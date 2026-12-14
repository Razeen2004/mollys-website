/// <reference types="@cloudflare/workers-types" />
/**
 * Quote-request endpoint — Cloudflare Worker route (called from worker/index.ts).
 *
 * Flow: parse → honeypot/min-fill-time → server-side validation → Turnstile
 * verification → rate limit + duplicate check (KV, optional) → email via
 * Resend → JSON response. Submissions are never silently discarded: every
 * failure returns an explicit error to the client (which shows direct
 * contact fallbacks), and delivery failures are logged with a submission ID.
 *
 * Required environment variables (Cloudflare Pages → Settings → Variables;
 * local dev: .dev.vars — see .env.example):
 *   TURNSTILE_SECRET_KEY  — Turnstile secret (server side)
 *   RESEND_API_KEY        — transactional email provider API key
 *   SALES_EMAIL           — where quote requests are delivered
 *   QUOTES_FROM_EMAIL     — verified sender, e.g. quotes@<domain>
 * Optional KV binding:
 *   RATE_LIMIT            — enables per-IP rate limiting + duplicate guard
 *
 * Logging policy: only submission ID, country, product type, and outcome are
 * logged — never names, emails, phone numbers, or message content.
 */

export interface QuoteEnv {
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  SALES_EMAIL?: string;
  QUOTES_FROM_EMAIL?: string;
  RATE_LIMIT?: KVNamespace;
}

export interface QuoteSubmission {
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  productType: string;
  productProtected: string;
  dimensions: string;
  weight: string;
  quantity: string;
  sampleRequest: string;
  deliveryDate: string;
  destination: string;
  printing: string;
  message: string;
  consent: string;
  website: string; // honeypot — must be empty
  startedAt: string;
  turnstileToken: string;
}

const FIELD_LIMITS: Record<keyof Omit<QuoteSubmission, 'turnstileToken'>, number> = {
  name: 200,
  company: 200,
  email: 254,
  phone: 40,
  country: 100,
  productType: 100,
  productProtected: 200,
  dimensions: 120,
  weight: 120,
  quantity: 120,
  sampleRequest: 10,
  deliveryDate: 30,
  destination: 200,
  printing: 300,
  message: 5000,
  consent: 10,
  website: 200,
  startedAt: 30,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_FILL_MS = 3000;
const RATE_LIMIT_MAX = 5; // submissions per IP per window
const RATE_LIMIT_WINDOW_S = 3600;
const DUPLICATE_WINDOW_S = 600;

/** Trim, strip control characters (keep newlines in message), cap length. */
export function sanitize(value: unknown, maxLen: number, keepNewlines = false): string {
  if (typeof value !== 'string') return '';
  const pattern = keepNewlines
    ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g
    : /[\u0000-\u001f\u007f-\u009f]/g;
  const capped = value.replace(pattern, ' ').trim().slice(0, maxLen);
  // Don't leave half of a UTF-16 surrogate pair (e.g. an emoji) at the cut.
  return /[\uD800-\uDBFF]$/.test(capped) ? capped.slice(0, -1) : capped;
}

export function parseSubmission(raw: Record<string, unknown>): QuoteSubmission {
  const get = (key: keyof typeof FIELD_LIMITS, keepNewlines = false) =>
    sanitize(raw[key], FIELD_LIMITS[key], keepNewlines);
  return {
    name: get('name'),
    company: get('company'),
    email: get('email'),
    phone: get('phone'),
    country: get('country'),
    productType: get('productType'),
    productProtected: get('productProtected'),
    dimensions: get('dimensions'),
    weight: get('weight'),
    quantity: get('quantity'),
    sampleRequest: get('sampleRequest'),
    deliveryDate: get('deliveryDate'),
    destination: get('destination'),
    printing: get('printing'),
    message: get('message', true),
    consent: get('consent'),
    website: get('website'),
    startedAt: get('startedAt'),
    turnstileToken: typeof raw.turnstileToken === 'string' ? raw.turnstileToken.slice(0, 4096) : '',
  };
}

/** Returns a user-facing error message, or null if the submission is valid. */
export function validateSubmission(s: QuoteSubmission, now = Date.now()): string | null {
  // Honeypot filled or form submitted faster than a human could: treat as
  // spam but do not reveal why. A negative elapsed time means the buyer's
  // clock runs ahead of ours — not evidence of a bot, so it passes.
  const started = Number(s.startedAt);
  const elapsed = now - started;
  if (s.website !== '' || !Number.isFinite(started) || (elapsed >= 0 && elapsed < MIN_FILL_MS)) {
    return 'Submission could not be verified. Please try again.';
  }
  if (!s.name) return 'Please enter your name.';
  if (!s.email || !EMAIL_RE.test(s.email)) return 'Please enter a valid email address.';
  if (!s.country) return 'Please enter your country.';
  if (s.consent !== 'yes') return 'Please confirm the privacy acknowledgement.';
  if (!s.turnstileToken) return 'Spam-protection check missing. Please try again.';
  return null;
}

async function verifyTurnstile(secret: string, token: string, ip: string | null): Promise<boolean> {
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false; // verification unreachable → fail closed, with the normal 403 message
  }
}

/** Plain-text email body. No user value is used in any header except reply_to (validated email). */
export function buildEmailText(s: QuoteSubmission, id: string): string {
  const row = (label: string, value: string) => (value ? `${label}: ${value}\n` : '');
  return (
    `New quote request (${id})\n` +
    `----------------------------------------\n` +
    row('Name', s.name) +
    row('Company', s.company) +
    row('Email', s.email) +
    row('Telephone / WhatsApp', s.phone) +
    row('Country', s.country) +
    row('Packaging product', s.productType) +
    row('Product being protected', s.productProtected) +
    row('Approximate dimensions', s.dimensions) +
    row('Product weight', s.weight) +
    row('Estimated quantity', s.quantity) +
    row('Sample requested', s.sampleRequest === 'yes' ? 'Yes — free sample, buyer pays shipping' : '') +
    row('Required delivery date', s.deliveryDate) +
    row('Shipping destination', s.destination) +
    row('Printing requirements', s.printing) +
    (s.message ? `\nMessage:\n${s.message}\n` : '') +
    `----------------------------------------\n` +
    `Consent: given · Sent via the website quote form.\n`
  );
}

/**
 * HMAC-SHA-256 keyed with a server secret. A plain hash of an IPv4 address (or
 * of a known email) is reversible by brute force; a keyed hash is not without
 * the secret, so what KV stores is pseudonymous rather than merely obscured.
 */
async function keyedHash(secret: string, input: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(input));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function json(status: number, body: object, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

/** Identity of a submission's content: every field the sales team would see. */
function duplicateFingerprint(s: QuoteSubmission): string {
  const { startedAt: _s, turnstileToken: _t, website: _w, ...content } = s;
  return JSON.stringify(content);
}

async function handlePost(request: Request, env: QuoteEnv): Promise<Response> {
  const id = crypto.randomUUID().slice(0, 8);
  const ip = request.headers.get('CF-Connecting-IP');

  // Same-origin only: browsers always send Origin on cross-site POSTs.
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    console.log(`quote ${id}: rejected (origin)`);
    return json(403, { error: 'Request origin not allowed.' });
  }
  if (!(request.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) {
    return json(415, { error: 'Invalid request.' });
  }
  if (Number(request.headers.get('Content-Length') ?? '0') > 32_768) {
    return json(413, { error: 'Request too large.' });
  }

  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return json(400, { error: 'Invalid request.' });
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  const submission = parseSubmission(raw);
  const validationError = validateSubmission(submission);
  if (validationError) {
    console.log(`quote ${id}: rejected (validation) country=${submission.country || '-'}`);
    return json(400, { error: validationError });
  }

  // Configuration must fail loudly — never pretend a submission was handled.
  if (!env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY || !env.SALES_EMAIL || !env.QUOTES_FROM_EMAIL) {
    console.error(`quote ${id}: SERVER MISCONFIGURED — missing env vars`);
    return json(500, {
      error: 'The quote form is not fully configured yet. Please contact us by email or WhatsApp instead.',
    });
  }

  const human = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, submission.turnstileToken, ip);
  if (!human) {
    console.log(`quote ${id}: rejected (turnstile)`);
    return json(403, { error: 'Spam-protection check failed. Please reload the page and try again.' });
  }

  // Duplicate suppression + rate limiting (best-effort; requires KV binding).
  // Both keys are written only AFTER a successful delivery: a duplicate key
  // must mean "this exact request already reached sales", and the rate limit
  // counts delivered emails — so a retry after an outage is never swallowed
  // and an outage never locks a buyer out. KV is eventually consistent and
  // non-atomic, so this is a volumetric brake, not the spam gate (Turnstile is).
  let dupKey: string | null = null;
  let ipKey: string | null = null;
  let ipCount = 0;
  if (env.RATE_LIMIT) {
    try {
      // Keyed with the Turnstile secret (already required) so no extra config is needed.
      const secret = env.TURNSTILE_SECRET_KEY;
      dupKey = `dd:${await keyedHash(secret, duplicateFingerprint(submission))}`;
      if (await env.RATE_LIMIT.get(dupKey)) {
        console.log(`quote ${id}: duplicate suppressed`);
        return json(200, { ok: true }); // identical request was delivered minutes ago
      }
      if (ip) {
        ipKey = `rl:${await keyedHash(secret, ip)}`;
        ipCount = Number((await env.RATE_LIMIT.get(ipKey)) ?? '0');
        if (ipCount >= RATE_LIMIT_MAX) {
          console.log(`quote ${id}: rejected (rate limit)`);
          return json(429, { error: 'Too many requests. Please try again later or email us directly.' });
        }
      }
    } catch (err) {
      // KV trouble must not block a legitimate lead.
      console.error(`quote ${id}: rate-limit check failed`, err);
    }
  }

  // Deliver via Resend (docs/07-forms-and-email.md documents the choice and alternatives).
  const emailRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `Website Quote Form <${env.QUOTES_FROM_EMAIL}>`,
      to: [env.SALES_EMAIL],
      reply_to: submission.email,
      subject: `Quote request — ${submission.productType || 'packaging'} — ${submission.country}`,
      text: buildEmailText(submission, id),
    }),
  });

  if (!emailRes.ok) {
    const status = emailRes.status;
    console.error(`quote ${id}: DELIVERY FAILED (resend ${status})`);
    return json(502, {
      error: 'Your request could not be delivered right now.',
    });
  }

  console.log(
    `quote ${id}: delivered country=${submission.country} product=${submission.productType || '-'}`
  );

  if (env.RATE_LIMIT) {
    try {
      if (dupKey) await env.RATE_LIMIT.put(dupKey, '1', { expirationTtl: DUPLICATE_WINDOW_S });
      if (ipKey) {
        await env.RATE_LIMIT.put(ipKey, String(ipCount + 1), { expirationTtl: RATE_LIMIT_WINDOW_S });
      }
    } catch (err) {
      // The email already went out; a KV write failure only weakens the brake.
      console.error(`quote ${id}: rate-limit bookkeeping failed`, err);
    }
  }
  return json(200, { ok: true });
}

/** Single entry point: POST is the only supported method. */
export async function handleQuoteRequest(request: Request, env: QuoteEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return json(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  }
  return handlePost(request, env);
}
