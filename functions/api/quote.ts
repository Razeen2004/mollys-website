/// <reference types="@cloudflare/workers-types" />
/**
 * Quote-request endpoint — Cloudflare Pages Function.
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

interface Env {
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
  return value.replace(pattern, ' ').trim().slice(0, maxLen);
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
  // spam but do not reveal why.
  const started = Number(s.startedAt);
  if (s.website !== '' || !Number.isFinite(started) || now - started < MIN_FILL_MS) {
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
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body,
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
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

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function json(status: number, body: object): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function handlePost(request: Request, env: Env): Promise<Response> {
  const id = crypto.randomUUID().slice(0, 8);
  const ip = request.headers.get('CF-Connecting-IP');

  let raw: Record<string, unknown>;
  try {
    raw = (await request.json()) as Record<string, unknown>;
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

  // Rate limiting + duplicate suppression (best-effort; requires KV binding).
  if (env.RATE_LIMIT) {
    try {
      if (ip) {
        const ipKey = `rl:${await sha256Hex(ip)}`;
        const count = Number((await env.RATE_LIMIT.get(ipKey)) ?? '0');
        if (count >= RATE_LIMIT_MAX) {
          console.log(`quote ${id}: rejected (rate limit)`);
          return json(429, { error: 'Too many requests. Please try again later or email us directly.' });
        }
        await env.RATE_LIMIT.put(ipKey, String(count + 1), { expirationTtl: RATE_LIMIT_WINDOW_S });
      }
      const dupKey = `dd:${await sha256Hex(submission.email + '|' + submission.message)}`;
      if (await env.RATE_LIMIT.get(dupKey)) {
        console.log(`quote ${id}: duplicate suppressed`);
        return json(200, { ok: true }); // already delivered moments ago
      }
      await env.RATE_LIMIT.put(dupKey, '1', { expirationTtl: DUPLICATE_WINDOW_S });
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
  return json(200, { ok: true });
}

/** Single entry point: POST is the only supported method. */
export const onRequest: PagesFunction<Env> = async (context) => {
  if (context.request.method !== 'POST') {
    return json(405, { error: 'Method not allowed.' });
  }
  return handlePost(context.request, context.env);
};
