# 06 — Deployment, Environments & Rollback

Stack: **GitHub → Cloudflare Pages** (static output + one Pages Function). No servers,
no database. Hosting cost: $0 on the Pages free tier.

## One-time setup

### 1. GitHub
```bash
# from site/ (already a git repo with commits)
git remote add origin https://github.com/<org>/shuoyou-packaging-website.git
git push -u origin main
```

### 2. Cloudflare Pages project
Dashboard → Workers & Pages → Create → Pages → Connect to Git → pick the repo.

| Setting | Value |
|---|---|
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Functions | auto-detected from `functions/` |

### 3. Turnstile
Dashboard → Turnstile → Add site (the production domain + `*.pages.dev` for previews).
Widget mode: **Managed**. Copy the site key and secret key.

### 4. Resend (quote-email delivery)
1. Create an account at resend.com, add and verify the company domain (DNS records).
2. Create an API key.
3. Decide the sender (`quotes@<domain>`) and recipient (`sales@<domain>`).

### 5. Environment variables (Pages → Settings → Environment variables)

Set for **Production** (and Preview where marked):

| Variable | Scope | Value |
|---|---|---|
| `SITE_URL` | Production | `https://www.<domain>` — build-time |
| `PUBLIC_TURNSTILE_SITE_KEY` | Production + Preview | Turnstile site key — build-time |
| `TURNSTILE_SECRET_KEY` | Production + Preview | Turnstile secret — **encrypt** |
| `RESEND_API_KEY` | Production | Resend key — **encrypt** |
| `SALES_EMAIL` | Production + Preview | where quotes are delivered |
| `QUOTES_FROM_EMAIL` | Production | verified sender |

Preview deployments without the Resend key fail loudly (HTTP 500 with a visible
"form not configured" message) — they never pretend to send.

### 6. Optional: rate-limit KV
Workers & Pages → KV → create namespace `quote-rate-limit`. Pages project → Settings →
Functions → KV bindings → bind as **`RATE_LIMIT`**. Without it the function still works
(Turnstile + honeypot + fill-time remain); with it you get per-IP limits (5 delivered
quotes/hour) and duplicate suppression (an identical submission within 10 min). Both
keys are written only **after** Resend accepts the email, so a retry after a delivery
failure is never swallowed and failures never use up a buyer's quota. Keys are HMAC-SHA-256
hashes keyed with `TURNSTILE_SECRET_KEY`: neither IPs nor form content are stored in
readable or brute-forceable form (rotating that secret simply resets the counters).

The API **fails open** on KV problems, by design: a missing binding skips the
rate-limit/duplicate checks entirely, and a KV runtime error is caught and logged while
the submission proceeds — a legitimate lead is never lost to KV trouble. This is
acceptable because spam control does not depend on KV: Turnstile fails **closed**
(missing secret → HTTP 500, failed verification → 403), and honeypot/fill-time/field
caps run before any KV access. Use a separate KV namespace for staging so tests never
touch production rate-limit data.

### 7. Custom domain
Pages project → Custom domains → add `www.<domain>` (and apex redirect). Cloudflare
issues TLS automatically. HSTS is already sent via `public/_headers`.

## Environments

| Environment | Trigger | Indexable? |
|---|---|---|
| Local dev | `npm run dev` | noindex (not `main` build) |
| Preview | any non-`main` branch push → `<hash>.<project>.pages.dev` | **noindex + robots disallow** (automatic: `CF_PAGES_BRANCH` ≠ `main`) |
| Production | push/merge to `main` | indexable |

Indexation is triple-guarded: per-page `<meta name="robots">`, generated robots.txt, and
the fact that previews live on hashed subdomains.

## Deploying changes

```bash
git checkout -b content/update-moq   # any branch name
# edit content files
npm run verify                        # types + build + tests + site checks
git commit -am "Confirm MOQ for air column bags"
git push -u origin content/update-moq # → preview URL appears on the PR
# review the preview, then merge to main → production deploys (~1 min)
```

## Rollback

Two options, both safe:
- **Instant (dashboard):** Pages → Deployments → pick the previous good deployment →
  "Rollback to this deployment". Takes effect immediately, no rebuild.
- **Via git:** `git revert <bad-commit> && git push` — rebuilds and redeploys.

Secrets are versionless — changing an env var requires a new deployment to take effect
(Pages → Deployments → Retry deployment is enough).

## Post-launch checklist
1. Set all 🔴 env vars with real values; redeploy.
2. Submit a real test quote end-to-end; confirm the email arrives with Reply-To set.
3. Register the domain in Google Search Console + Bing Webmaster; submit `sitemap-index.xml`.
4. Run Lighthouse on the production URL (expect ≥95 on all categories; fix regressions).
5. Verify Turnstile analytics show challenges being solved (not blocked traffic).
