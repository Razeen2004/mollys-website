# 13 — Quotation Integration Test Plan (Turnstile + KV + Resend, live)

**Status: NOT YET EXECUTED.** This is the procedure for the first real end-to-end
test once credentials exist. Nothing here has been run; all pipeline behavior so far
is verified by 20 unit tests with mocked Turnstile/Resend only.

**Rule: every step that touches an external service needs the owner's go-ahead
first.** No step here may run against production until staging passes.

## 0. Prerequisites (owner-provided)

| Item | Who | Notes |
|---|---|---|
| Cloudflare account + Pages project connected to the repo | Molly / DNS owner | docs/06 §1–2 |
| Turnstile site + secret key | created in the same Cloudflare account | add BOTH the production domain and `*.pages.dev` as allowed hostnames, or staging fails |
| Resend account, **domain `gzshuoyou.com` verified** (DKIM records live) | Molly / DNS owner | verification can take minutes–hours after DNS edit |
| Resend API key | from the Resend dashboard | **never pasted into chat, email, commits, or reports** — entered only in Cloudflare's encrypted env-var UI (or a password manager hand-off) |
| A test recipient inbox the tester can read | tester | use a mailbox the tester controls, NOT the real sales inbox, for staging |
| KV namespace `quote-rate-limit` bound as `RATE_LIMIT` | Cloudflare dashboard | optional but should be bound for staging so rate-limit tests run |

## 1. Staging environment (do this before production)

Cloudflare Pages **preview deployments are the staging environment**: any non-`main`
branch push deploys to `https://<hash>.<project>.pages.dev` —

- access-limited in practice (hashed URL, never linked anywhere),
- automatically **noindex** (`CF_PAGES_BRANCH ≠ main`: meta robots + robots.txt disallow),
- runs the real Pages Function, KV binding, and env vars with **Preview** scope.

Setup:
1. Set Preview-scoped env vars: `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`,
   `RESEND_API_KEY` (temporarily), `QUOTES_FROM_EMAIL` (the verified sender),
   `SALES_EMAIL` = **the tester's inbox**, not the sales mailbox.
2. Push a trivial branch (e.g. `staging-test`) → note the preview URL.
3. **Protect the deployment before loading real credentials.** Preview URLs are
   unguessable but still public — anyone who has the URL can open the page. Noindex
   and robots.txt control indexing, not access; they are not security. The
   project's default `<project>.pages.dev` hostname is additionally **name-guessable**
   and publicly reachable as soon as any production-branch deployment exists.
   Before setting real staging credentials: enable the Pages Access policy for
   preview deployments (project settings → "Enable access policy") and extend the
   Access application to cover `<project>.pages.dev` itself; then verify from a
   logged-out browser/incognito window that both the preview URL and the project
   hostname prompt for authentication. Keep this in place until the go-live gate
   (docs/14 step 11).

Local alternative (no Cloudflare account needed, still real function code):
`npm run build && npx wrangler pages dev dist` with a `.dev.vars` file (names in
`.env.example`). This exercises the real function + real Turnstile/Resend if real
keys are in `.dev.vars` — treat that as a credentialed test requiring the same
approvals.

## 2. Positive test (staging)

1. Open `<preview-url>/request-quote/`. Confirm the **Turnstile widget renders as
   the real Managed widget** (no amber "test key" chip).
2. Fill: name, email (tester's second address), country, product, dimensions,
   weight, quantity, tick sample request + consent. Submit.
3. **Expected:** success banner ("Thank you — your request has been sent"); form
   clears.
4. **Confirm actual receipt** in the tester inbox:
   - From: `Website Quote Form <quotes@gzshuoyou.com>`
   - Subject: `Quote request — <product> — <country>`
   - Body contains every filled field incl. `Product weight` and
     `Sample requested: Yes — free sample, buyer pays shipping`
   - **Reply-To is the buyer address** — press Reply and check the To: field.
   - Headers show DKIM `pass` for `gzshuoyou.com` (in Gmail: "show original").
5. Check function logs (Pages project → Functions → **Real-time logs**, or
   `npx wrangler pages deployment tail`): expect `quote <id>: delivered country=…`
   and confirm **no name/email/message content appears in any log line**.

## 3. Negative tests (staging, in this order)

| # | Test | How | Expected |
|---|---|---|---|
| N1 | Missing required fields | submit empty form | inline client errors; no network call |
| N2 | Missing Turnstile token | `fetch POST /api/quote` from the browser console with valid JSON but no `turnstileToken` | 400/403 JSON error; failure banner path |
| N3 | Invalid / reused Turnstile token | same, `turnstileToken: "junk"`; then re-POST a token already consumed by an earlier submission (Turnstile tokens are single-use) | 403 "Spam-protection check failed" in both cases; log `rejected (turnstile)` |
| N4 | Honeypot | console POST with `website: "x"` + otherwise valid | 400 opaque "could not be verified" |
| N5 | Duplicate suppression | submit the identical form twice within 10 min (real form, after the first was delivered); then change any one field and submit again | 2nd returns success banner but **only one email arrives**; log `duplicate suppressed`. The changed 3rd submission **is delivered** |
| N6 | Rate limit | 6 distinct submissions from one IP within an hour (vary message) | 6th → 429 banner "Too many requests"; log `rejected (rate limit)` (requires KV bound) |
| N7 | Email delivery down | temporarily set `RESEND_API_KEY` to an invalid value, redeploy preview, submit | **failure banner with contact fallback — never a success**; log `DELIVERY FAILED (resend 401)`; restore the key afterwards |
| N8 | Misconfiguration | remove `SALES_EMAIL` from Preview, redeploy, submit | 500 "form is not fully configured"; log `SERVER MISCONFIGURED`; restore |

## 4. Pass criteria

All of: positive email received with correct content/Reply-To/DKIM; N1–N8 behave as
listed; **no PII in logs**; no console errors on the page; success banner appears
**only** when an email was actually accepted by Resend (or suppressed as duplicate
of a delivered one).

## 5. Cleanup & rollback

1. Remove `RESEND_API_KEY` from **Preview** scope (keep it Production-only).
2. Point `SALES_EMAIL` Preview value back to a placeholder, or remove it.
3. Delete the staging branch; preview deployments expire with it.
4. Delete any KV keys created (optional — `rl:*`/`dd:*` entries expire by TTL
   within 1 hour / 10 minutes anyway).
5. Nothing in production was touched; there is nothing else to roll back.

## 6. Production re-test (after go-live, from the runbook)

Repeat §2 once on the production domain with `SALES_EMAIL` = the real sales inbox —
one submission, marked "TEST" in the message, confirmed received, then delete the
email. Negative tests are NOT repeated on production (N6/N7/N8 would disturb a live
service); staging already proved them.
