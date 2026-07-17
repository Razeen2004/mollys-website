# 10 — Verification Report

Date: 2026-07-17 · Commit: see `git log`. Re-run everything with `npm run verify`
(+ `node tests/responsive-check.mjs` and `node tests/interaction-check.mjs` against a
running `npm run preview`).

## Automated results — all passing

| Suite | Scope | Result |
|---|---|---|
| `astro check` + `tsc -p functions` | Types across 36 site files + the Pages Function | **0 errors, 0 warnings** |
| `npm test` (node:test) | 17 tests: sanitization, validation rules, honeypot/fill-time opacity, length caps, header-injection neutralization, email body; function E2E: happy path, 405, Turnstile fail (403), missing config (500), delivery fail (502), rate limit (429 on 6th), duplicate suppression, pre-external-call validation | **17/17 pass** |
| `tests/site-checks.mjs` | 19 built pages: every internal link & asset resolves; unique titles & ≤165-char descriptions; canonical/OG/twitter present; exactly one h1; lang, skip link, main landmark; every img has alt; every visible control has a label; JSON-LD parses and contains no `offers`/ratings; no template leakage; sitemap (trailing slashes, ≥15 URLs, legal pages excluded), robots.txt, 404, `_headers`, OG image, favicon | **1335 checks, 0 failures** |
| `tests/responsive-check.mjs` | 19 pages × 360/390/768/1024/1280/1600 px: zero horizontal overflow, zero console/page errors; full-page screenshots at 390 & 1280 saved to `tests/screens/` | **114 page-loads clean** |
| `tests/interaction-check.mjs` | 20 checks: empty-submit inline errors + focus to first invalid; aria-invalid; email format; error clears on input; delivery-failure banner (no silent discard) with focus + re-enabled button + contact fallback; `?product=` preselect; router recommendation + `aria-pressed`; dropdown open/Escape; skip link first tab stop; drawer open/close/Escape/focus return; sticky bar visible | **20/20 pass** |

## Defects found and fixed during verification

1. **Inline scripts vs CSP** — Astro inlined small scripts, which the strict
   `script-src 'self'` CSP would block in production → forced external bundles
   (`assetsInlineLimit: 0`). Client JS total after fix: **1.9 KB gzipped**.
2. **Turnstile mobile viewport expansion** — Cloudflare-injected body-level overlays
   expanded the 360 px layout viewport to 366 px (6 px horizontal scroll) → fixed with
   `overflow-x: clip` on `html, body` (keeps `position: sticky` working, unlike `hidden`).
3. **Six meta descriptions over 160 chars** → rewritten.
4. Off-canvas drawer contributing scrollable overflow → clipped at the drawer container.

## Performance review

- Homepage payload (gzipped): HTML 9.7 KB · CSS 5.6 KB · **JS 1.9 KB** · fonts: 2
  self-hosted variable woff2 (Archivo, Inter — latin subsets load first) · zero images
  above the fold (inline SVG diagrams) → no CLS sources: all SVGs have explicit
  dimensions, the Turnstile slot reserves its 65 px.
- No third-party requests except Turnstile (required for the form, loaded only on pages
  with the form). No analytics, no trackers, no animation libraries, no framework runtime.
- Static HTML from Cloudflare's edge → TTFB-bound LCP. Expected Lighthouse ≥ 95 across
  categories; re-measure on the production URL after launch (dashboard checklist, docs/06).

## Accessibility review (WCAG 2.2 AA target)

Implemented and verified: semantic landmarks & heading order (machine-checked) · skip
link (first tab stop, tested) · keyboard: dropdown, drawer, router, form all operable,
Escape closes overlays, focus is moved on open/close/submit/error (tested) · visible
focus rings (`:focus-visible`, 2 px teal offset) · labels on every control, errors tied
via `aria-describedby`/`aria-invalid`, `role=alert`/`status` banners receive focus ·
48 px minimum targets (buttons/inputs/toggles) · contrast from the verified brand-guide
pairs (navy/white 9.4:1, ink/white 14.8:1, slate/white 7:1, white/orange 4.9:1; teal
only ≥18 px or with labels) · `prefers-reduced-motion` disables all transitions ·
`tabular-nums` spec tables that stack on mobile · `lang="en"` everywhere · decorative
SVGs `aria-hidden`, diagrams get `role="img"` + labels.
Known limits: automated checks are structural; a human screen-reader pass (NVDA/VoiceOver)
is recommended before launch and after real photography lands (alt-text review).

## Not verifiable in this environment (documented, not skipped silently)

- **Real email delivery** — requires live Resend + domain DNS; the API contract is
  mocked in tests; first-deploy checklist includes a real end-to-end submission.
- **Turnstile production behavior** — test keys used; managed-mode challenge UX must be
  spot-checked after real keys are set.
- **Cloudflare `_headers` application** — header file syntax follows Pages spec; verify
  with `curl -I` after first deploy (checklist item).
