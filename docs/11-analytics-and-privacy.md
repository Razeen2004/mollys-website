# 11 — Analytics & Privacy

## Recommendation

Launch with **no analytics script**, then add **Cloudflare Web Analytics** (free,
cookie-less, no cross-site tracking, GDPR-friendly, no consent banner required in most
jurisdictions) once traffic questions actually arise. It answers the questions a B2B
brochure site has — which pages get read, where quote clicks come from — without
consent-management overhead. Do **not** add Google Analytics/ads pixels by default;
they would force a consent banner and add exactly the "invasive marketing scripts" the
brief excludes.

To enable later: Cloudflare dashboard → Web Analytics → add site → paste the beacon
`<script>` into `Base.astro`, extend the CSP (`script-src`/`connect-src` +
`https://static.cloudflareinsights.com`), and update the privacy policy section marked
with the amber chip.

## What is collected today (documented for the privacy policy)

| Data | Purpose | Third party | Retention |
|---|---|---|---|
| Quote-form fields (name, company, email, phone, country, product details, message) | Answering the inquiry — single purpose | Cloudflare (transport/function), Resend (email delivery) | Sales mailbox, business-correspondence retention `[TO CONFIRM]` |
| IP address | Spam protection: Turnstile verification; rate limiting (stored as a **keyed hash**, ≤1 h TTL, only if KV enabled) | Cloudflare | ≤ 1 hour (keyed hash) |
| Submission fingerprint | Duplicate suppression: one keyed hash of all form fields, written only after delivery (only if KV enabled) | Cloudflare | 10 minutes (keyed hash; content not recoverable) |
| Function logs | Delivery monitoring | Cloudflare | Submission ID, country, product type, outcome — **no PII** |
| Turnstile browser signals | Human verification | Cloudflare | per Cloudflare policy |
| Cookies | — | none set by the site | — |

Consent: the form requires an explicit acknowledgement checkbox; its state is recorded
in the delivered email. No consent banner is needed while the site sets no cookies and
runs no analytics.

The privacy policy page (`/privacy-policy/`) states all of the above accurately and is
flagged `[LEGAL REVIEW]` — the description of behavior is correct, but jurisdictional
wording (GDPR/PIPL specifics, retention periods) must be reviewed by a lawyer before
launch. That review is item 22 in docs/05.
