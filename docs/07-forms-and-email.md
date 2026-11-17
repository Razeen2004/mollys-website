# 07 — Quote Form: Delivery, Security & Decisions

## How a submission travels

1. **Browser** (`src/scripts/form.ts`): inline validation (3 required fields), Turnstile
   widget token, honeypot + fill-time signals, `fetch POST /api/quote` as JSON. Button
   disabled while sending (duplicate-click guard).
2. **Pages Function** (`functions/api/quote.ts`):
   sanitize (control chars stripped, hard length caps) → validate (authoritative) →
   **Turnstile server-side verification** (`siteverify`, with IP) → optional KV checks:
   duplicate suppression (keyed hash of every content field, 10 min) and rate limit
   (5 delivered quotes/IP/hour, keyed-hash IPs) → **Resend API** email to `SALES_EMAIL`
   with `Reply-To` = the buyer → only then are the KV keys written, so a failed delivery
   never marks a retry as a duplicate or counts against the limit.
3. **Sales team** replies directly from the mailbox — the buyer's reply lands in the
   normal email thread. No CRM, no database, nothing else to maintain.

## Email roles — who is what (read before setup)

| Role | Value | Needs a real mailbox? | Needs DNS? |
|---|---|---|---|
| **Verified sending domain** | `gzshuoyou.com`, verified in Resend | — | Yes: Resend's DKIM (+ SPF/return-path) TXT/CNAME records |
| **Sending address** (`QUOTES_FROM_EMAIL`) | e.g. `quotes@gzshuoyou.com` | **No** — Resend sends from any address on the verified domain; the mailbox does not have to exist | covered by domain verification |
| **Sales recipient** (`SALES_EMAIL`) | `mollyxu@gzshuoyou.com` | **Yes** — this is where quotes arrive; must be a working inbox | its existing MX records (unchanged) |
| **Reply-To** | the buyer's email (validated server-side) | — | — |

Key implications: Resend does **not** host or create any mailbox — it only sends.
Adding Resend's DNS records does **not** touch the domain's MX records, so existing
company email keeps working; still, whoever edits DNS should confirm the MX records
are left untouched. A DMARC record (`_dmarc` TXT, e.g. `v=DMARC1; p=none; rua=…`) is
recommended for deliverability if the domain has none. Buyers get an on-page success
confirmation; no automatic confirmation email is sent to the buyer (deliberate:
avoids backscatter spam and keeps the pipeline one-directional — can be added
post-launch if wanted).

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

- `npm test` — 30 unit/E2E tests cover validation, Turnstile failure (incl. network
  errors), rate limiting, duplicates, retry after delivery failure, KV fail-open, clock
  skew, keyed hashing, header-injection neutralization, and the weight/sample-request
  email rows.
- `npm run test:csp` (part of `npm run verify`; needs local Chrome) — serves the build
  with the production CSP and fails on any violation or any styling difference.
- Local end-to-end with the real function: `npx wrangler pages dev dist` after
  creating `.dev.vars` (copy keys from `.env.example`).
- After first production deploy: submit one real quote and confirm receipt + Reply-To.
