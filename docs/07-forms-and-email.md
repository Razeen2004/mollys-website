# 07 — Quote Form: Delivery, Security & Decisions

## How a submission travels

1. **Browser** (`src/scripts/form.ts`): inline validation (3 required fields), Turnstile
   widget token, honeypot + fill-time signals, `fetch POST /api/quote` as JSON. Button
   disabled while sending (duplicate-click guard).
2. **Pages Function** (`functions/api/quote.ts`):
   sanitize (control chars stripped, hard length caps) → validate (authoritative) →
   **Turnstile server-side verification** (`siteverify`, with IP) → optional KV rate
   limit (5/IP/hour, hashed IPs) + duplicate suppression (email+message hash, 10 min) →
   **Resend API** email to `SALES_EMAIL` with `Reply-To` = the buyer.
3. **Sales team** replies directly from the mailbox — the buyer's reply lands in the
   normal email thread. No CRM, no database, nothing else to maintain.

## Why Resend (and alternatives)

Chosen: **Resend** — simplest reliable transactional API (one HTTPS call, free tier
covers B2B quote volume ~100/day, domain verification gives clean DKIM/SPF deliverability).
Equivalent alternatives if preferred: Postmark (best deliverability reputation, paid),
AWS SES (cheapest at scale, most setup), or a form service (Basin/Formspree — less
control, another vendor with the data). Switching = replacing one `fetch` call in the
function.

## Failure behavior (no submission is silently discarded)

| Failure | Server response | What the buyer sees |
|---|---|---|
| Validation | 400 + specific message | Inline field errors |
| Turnstile fails | 403 | "Reload and try again" banner + contact fallback |
| Rate limit | 429 | "Try later or email us" banner |
| Missing configuration | 500 (logged `SERVER MISCONFIGURED`) | "Form not configured — contact us directly" |
| Resend outage | 502 (logged `DELIVERY FAILED`) | Failure banner with contact-page fallback |

The failure banner always links the contact page (email/WhatsApp), so a broken pipeline
degrades to a direct email, not a lost lead. Function logs (Cloudflare dashboard → your
Pages project → Functions → Logs) record submission ID, country, product type, and
outcome — **never** names, emails, or message content.

## Decisions made (and why)

- **No file-upload field.** Secure multipart handling means size limits, content-type
  verification, storage, and malware surface — disproportionate risk for v1. The form,
  success message, and sidebar direct buyers to attach photos to the email reply or send
  via WhatsApp. Nothing on the page pretends to accept files. Revisit only with a real
  need (then: presigned R2 uploads + strict type/size limits).
- **JSON POST, not multipart** — simpler validation, no parsing ambiguity.
- **Honeypot + minimum fill-time (3 s)** as cheap pre-filters ahead of Turnstile; spam
  rejections are deliberately opaque ("could not be verified").
- **Consent checkbox is required** and recorded in the email ("Consent: given").
- **Turnstile test keys in dev** — visible amber chip warns until real keys are set;
  the server never falls back silently (missing secret = loud 500).

## Testing it

- `npm test` — 17 unit/E2E tests cover validation, Turnstile failure, rate limiting,
  duplicates, delivery failure, and header-injection neutralization.
- Local end-to-end with the real function: `npx wrangler pages dev dist` after
  creating `.dev.vars` (copy keys from `.env.example`).
- After first production deploy: submit one real quote and confirm receipt + Reply-To.
