# 14 — Go-Live Runbook

Ordered procedure from "credentials exist" to "site is live and verified".
Marks **[GATE]** wherever an owner approval is required before continuing.
References: docs/06 (setup values), docs/13 (test procedure), docs/07 (email roles).

## Phase A — Pre-deployment (no external effects)

1. **[GATE — Molly]** Approvals in hand: domain/DNS access confirmed, Cloudflare
   account chosen, Resend account created, sender address decided
   (`quotes@gzshuoyou.com` — no mailbox needed, docs/07), sales recipient confirmed
   (`mollyxu@gzshuoyou.com`), sample policy and legal sign-off status known.
2. Verify local baseline: `git status` clean on `main`; `npm run verify` green;
   note the current commit and confirm tag (`pre-phase4` or later) exists for
   rollback.
3. **[GATE — legal]** Privacy policy + terms reviewed by a qualified person;
   effective dates set; draft banners removed **only after** sign-off (separate
   commit so it is independently revertable).

## Phase B — Infrastructure setup (creates external resources; no public site yet)

4. **[GATE — Molly]** Push the repo to GitHub (private), connect Cloudflare Pages
   (docs/06 §1–2: build `npm run build`, output `dist`, production branch `main`).
   The first production deployment then serves on `<project>.pages.dev`. That
   hostname is **publicly reachable and name-guessable**, and a `main` build on it
   is indexable (`CF_PAGES_BRANCH=main` → robots allow) — obscurity is not
   protection. So before or immediately after connecting the repo, put a
   Cloudflare Access application in front of `<project>.pages.dev` and its preview
   subdomains and keep it there until gate 11 (then remove it for go-live).
   Alternative: delay the first `main` deployment and run Phases B–C entirely from
   a non-`main` staging branch. Canonical URLs point at
   `https://www.gzshuoyou.com` either way, which limits SEO damage but is not an
   access control.
5. Create Turnstile widget (domain + `*.pages.dev`), KV namespace bound as
   `RATE_LIMIT`, and set all env vars per docs/06 §5 (secrets encrypted; **values
   never leave the Cloudflare UI**).
6. Verify Resend domain (DKIM records added by the DNS owner; confirm MX records
   untouched; add DMARC if absent — docs/07).

## Phase C — Staging validation

7. **[GATE — Molly]** Run the full staging test plan (docs/13 §1–5) on a preview
   deployment: positive test with real email receipt + Reply-To + DKIM pass, and
   negative tests N1–N8.
8. Verify security headers on the preview URL:
   `curl -sI https://<preview>/ | grep -iE 'content-security|strict-transport|x-frame|x-content|referrer'`
   and confirm `/_astro/*` returns `immutable`, `/api/quote` returns `no-store`.
9. Confirm preview is noindex (`curl -s https://<preview>/robots.txt` →
   `Disallow: /`; page source → `noindex`).
10. Fix anything found; re-run `npm run verify`; repeat §7 as needed.

## Phase D — Production release

11. **[GATE — Molly, final go-live authorization]** Explicit "go live" from the
    owner after C passes and legal sign-off exists.
12. Add the custom domain in Pages (`www.gzshuoyou.com` + apex redirect); DNS owner
    points the records as Cloudflare instructs; TLS auto-issues.
13. Confirm the production deployment was built from `main` (so
    `CF_PAGES_BRANCH=main` → indexable) **after** the domain is attached: check
    `https://www.gzshuoyou.com/robots.txt` shows `Allow: /` + sitemap line, and a
    page's source shows `index, follow` + correct canonical (`https://www.gzshuoyou.com/...`).
14. HTTPS checks: apex → www redirect, no mixed content, HSTS header present.
15. **Production smoke test** (docs/13 §6): one real quote submission marked TEST →
    received in the sales inbox, Reply-To correct → delete the test email.
16. Submit `sitemap-index.xml` to Google Search Console + Bing Webmaster (needs
    Molly's verification of domain ownership there).

## Phase E — Post-release (first 2 weeks)

17. Days 1–3: check Pages Function logs daily for `DELIVERY FAILED` /
    `SERVER MISCONFIGURED` / unusual rejection volume; check Turnstile analytics
    (challenges solved vs. blocked).
18. Confirm quote emails keep arriving (ask sales to flag any buyer who says they
    submitted but got no reply — that pattern means delivery issues).
19. Search Console: confirm pages indexed, no coverage errors; Lighthouse run on
    production (expect ≥95; investigate regressions).
20. Rollback conditions — roll back when: quote delivery is down and not fixable
    within a business day (dashboard → previous deployment), a content error
    misrepresents certifications or the factory relationship (fix-forward commit
    preferred; dashboard rollback if urgent), or security headers/TLS are broken.
    Rollback method: Pages → Deployments → previous good deployment → "Rollback"
    (instant), or `git revert` + push. DNS rollback (detach domain) only for a
    catastrophic problem — it takes the site offline, which is worse than most bugs.

## Standing rules

- One change per step; verify before the next.
- Secrets exist only in Cloudflare's encrypted env vars / `.dev.vars` (git-ignored).
- Nobody deploys, edits DNS, or creates accounts without the named [GATE] approval.
- The site never goes live with the legal-draft banners still showing.
