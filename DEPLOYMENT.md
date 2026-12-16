# Deployment Guide — Shuoyou Packaging (Astro + Cloudflare Workers Static Assets)

> Supersedes `docs/06-deployment.md` and the Pages-specific parts of `docs/07-forms-and-email.md`
> (the site was migrated from Cloudflare Pages Functions to Workers with Static Assets).
> Status: verified locally (build, 32 unit tests, 1788 site checks, CSP browser check, `wrangler dev`).
> **Not yet deployed to any Cloudflare account.**

## 1. Architecture

- **Astro 5, `output: 'static'`** — all 21 pages are pre-rendered HTML in `dist/`. No Astro adapter is
  needed because nothing is server-rendered (an adapter would only add weight and complexity).
- **One Cloudflare Worker per environment** (`worker/index.ts`) with **Static Assets** (`dist/`).
  `run_worker_first: ["/api/*"]` means pages, images, CSS, JS and fonts are served by Cloudflare's
  asset layer **without invoking the Worker**; only `POST /api/quote` runs code.
- `worker/quote.ts`: validation/sanitisation, honeypot + min-fill-time, same-origin check, Turnstile
  verification, optional KV rate limit + duplicate guard, email through Resend.
- `public/_headers`: CSP + security headers for assets. `scripts/postbuild.mjs` adds
  `X-Robots-Tag: noindex` to non-production builds. The API sets its own headers in code.
- `wrangler.jsonc` has **no account IDs or secrets**. Top level = production
  (`shuoyou-packaging`, custom domains), `env.staging` = staging (`shuoyou-packaging-staging`, workers.dev).

| | Staging | Production |
|---|---|---|
| Account | Developer's personal | Client's own |
| URL | `shuoyou-packaging-staging.<subdomain>.workers.dev` | `www.gzshuoyou.com` (+ apex) |
| Git branch | `staging` | `main` |
| `DEPLOY_ENV` (build var) | `staging` (noindex everywhere) | `production` (indexable) |
| Email from / to | `onboarding@resend.dev` → your own Resend account email | `quotes@gzshuoyou.com` → client mailbox |
| Turnstile | test keys at first, real keys optional | real keys, hostname = client domain |

## 2. Accounts needed
Cloudflare (free), GitHub (free), Resend (free, 100 emails/day, 3,000/month). No card required for any.

## 3. Environment variables

**Build-time (public, not secret)** — `.env` locally, *Build variables* in Workers Builds. See `.env.example`.
`DEPLOY_ENV`, `SITE_URL`, `PUBLIC_TURNSTILE_SITE_KEY`.

**Runtime secrets (Worker)** — `.dev.vars` locally, `wrangler secret put <NAME> --env staging` or dashboard
(Settings → Variables and Secrets) in Cloudflare. Never in git or the browser.

| Secret | Purpose |
|---|---|
| `TURNSTILE_SECRET_KEY` | Verifies the Turnstile token server-side. Staging test value: `1x0000000000000000000000000000000AA` (always passes) |
| `RESEND_API_KEY` | Resend API key (Sending access only) |
| `SALES_EMAIL` | Recipient of quotes. Staging: your Resend account email (the sandbox sender can only deliver there) |
| `QUOTES_FROM_EMAIL` | Sender. Staging: `onboarding@resend.dev`. Production: verified domain address |

If any is missing the API returns an explicit error (never silently drops a lead).
The `RATE_LIMIT` KV namespace is created automatically on first `wrangler deploy` (no ID in the repo).

## 4. Local development
```powershell
npm install
copy .dev.vars.example .dev.vars   # then edit
npm run dev        # Astro dev server (form API not available here)
npm run preview    # builds + runs the real Worker locally (wrangler dev, http://localhost:8787)
npm run verify     # types + build + all tests + site checks + CSP check
```

## 5. Staging deployment (developer account)
1. `npx wrangler login` (browser OAuth). Check with `npx wrangler whoami`.
2. Register a workers.dev subdomain if prompted (Dashboard → Workers & Pages).
3. Set secrets: `npx wrangler secret put RESEND_API_KEY --env staging` (repeat for the four secrets; values
   are typed at the prompt, not on the command line).
   - The worker must exist first: run step 4 once, then set secrets.
4. `npm run deploy:staging` (set `SITE_URL` to the workers.dev URL first so canonicals are right).
5. Test the form; the email arrives at your Resend account address.
6. **Git integration:** Dashboard → Workers & Pages → Create → Import a repository. Production branch =
   `staging`; build command `npm run build:staging`; deploy command `npx wrangler deploy --env staging`;
   build variables `DEPLOY_ENV=staging`, `SITE_URL`, `PUBLIC_TURNSTILE_SITE_KEY`.
   Disable non-production branch builds, or leave preview URLs off (already `preview_urls: false`).

Optional extra protection of unpublished content: put **Cloudflare Access** (free, ≤50 users) in front of the
workers.dev URL (Worker → Settings → Domains & Routes → Enable Cloudflare Access).

## 6. GitHub workflow
- Existing remote: `origin` = `GetsHype/shuoyou-packaging-website`. Nothing has been pushed or rewritten.
- `staging` branch → staging Worker; `main` → production Worker. Work on feature branches → PR into `staging`
  → test on staging → PR `staging` → `main`.
- Secrets never live in git (`.gitignore` excludes `.env*`, `.dev.vars`, `.wrangler/`).
- Handover: GitHub → Settings → Transfer ownership, or add the client as owner; then reconnect Workers Builds.

## 7. Production / client migration
1. Client creates Cloudflare + Resend accounts (free). Add the developer as a member if ongoing help is wanted.
2. Add `gzshuoyou.com` to Cloudflare as a zone. **Before changing nameservers** export/copy every existing DNS
   record and confirm MX, SPF (TXT), DKIM and DMARC records are present in Cloudflare exactly as before.
   Set mail-related records to **DNS only** (grey cloud). Do not change nameservers until verified.
3. Resend: add domain `gzshuoyou.com`, add the DKIM/SPF records it gives (merge into the *existing* SPF record,
   one SPF TXT only), wait for Verified. Create a Sending-only API key.
4. Cloudflare Turnstile: create a widget for `gzshuoyou.com` + `www.gzshuoyou.com`.
5. Transfer or connect the GitHub repo; create the production Worker via Workers Builds (branch `main`,
   build `npm run build:production`, deploy `npx wrangler deploy`; build vars `DEPLOY_ENV=production`,
   `SITE_URL=https://www.gzshuoyou.com`, `PUBLIC_TURNSTILE_SITE_KEY`).
6. Set the four production secrets on the Worker.
7. Custom domains are in `wrangler.jsonc` (`routes`); the deploy attaches them and issues SSL automatically.
   Decide apex vs www canonical (`SITE_URL`) and add a redirect for the other.
8. Verify HTTPS, `robots.txt` (Allow + Sitemap), `<meta robots>` = index, sitemap URLs, submit a real quote.
9. Submit the sitemap in Google Search Console. Keep a staging Worker (`staging` branch) on the client account.

## 8. Rollback
Dashboard → Worker → Deployments → select an earlier version → Rollback (instant). Or `npx wrangler rollback`.
Git: revert the commit on `main`; Workers Builds redeploys.

## 9. Free-tier limits (checked against Cloudflare docs 2026-12-14; re-verify before launch)
- Workers Free: 100,000 requests/day (static asset requests are free and unmetered; only Worker invocations
  count), 10 ms CPU per invocation. The quote endpoint is well within this.
- Workers KV Free: 100k reads/day, 1,000 writes/day (≈ 2 per submitted quote).
- Resend Free: 100 emails/day, 3,000/month. Turnstile: free. Workers Builds: free tier has a monthly build cap.
- Possible future costs: Workers Paid ($5/mo) if traffic outgrows limits; Resend Pro ($20/mo) for >3,000
  emails/month; domain renewal. Nothing in this setup enables paid services.

## 10. Troubleshooting
- *Form says "not fully configured"* → a secret is missing on that environment (`wrangler secret list --env staging`).
- *Resend 403/422 on staging* → sandbox sender can only email the Resend account owner's address.
- *Turnstile fails* → hostname not allowed on the widget, or secret/site key mismatch.
- *Pages indexed on staging* → check `DEPLOY_ENV` build variable; view-source for `noindex`.
- *Wrong canonicals/sitemap* → `SITE_URL` build variable.
- *Changed a secret/var in the dashboard but code unchanged* → redeploy not required for secrets; build vars need a new build.

## 11. Maintenance
`npm audit` monthly; update with `npm outdated`. Content edits: see `docs/08-content-editing.md`.
Known: `npm audit` reports advisories in Astro ≤7.4.6 (mostly SSR/dev-server features this static site does not use);
upgrading Astro 5 → 7 is a major migration and is deferred pending approval.

## Languages (English + Simplified Chinese)

- English lives at the root (`/…`, URLs unchanged); Simplified Chinese lives under `/zh/…`.
- The language switcher (top right of the header) links each page to its counterpart. `hreflang` alternates and the sitemap are generated automatically.
- Chinese pages are `src/pages/zh/**` (copies of the English pages with translated text). Product, category, FAQ, industry and certificate translations are overlays in `src/i18n/zh/*.ts`; shared UI strings are in `src/i18n/ui.ts` and `QuoteForm.astro`.
- When you change English copy, make the matching change in the Chinese file. Spec values marked `[待确认]` stay unconfirmed exactly like `[TO CONFIRM]`.
- Quote form submissions keep English product names as values, so the sales team sees the same data from both languages.
