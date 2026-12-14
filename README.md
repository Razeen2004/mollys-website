# Shuoyou Packaging — Production Website

Production website for **Shuoyou Packaging** (trading brand of Guangzhou Shuoyou
Technology Co., Ltd. / 广州硕优科技有限公司), a factory-direct manufacturer of air-column
and inflatable protective packaging. Built with Astro + TypeScript, deployed via
GitHub → Cloudflare Workers (Static Assets), with one Worker route powering the quote-request form.

> ✅ **Name resolved 2026-07-20:** the business license confirms "Shuoyou" (the project
> brief's "Shouyou" was a typo). Logo, content, and domain (`gzshuoyou.com`) are updated.
> Remaining pre-launch items: [docs/05-content-gaps.md](docs/05-content-gaps.md).

## Quick start

```bash
npm install
npm run dev        # http://localhost:4321
npm run verify     # types + build + all tests + site checks
npm run preview    # serve the production build
```

Full local test matrix (needs a running preview + local Chrome):

```bash
node tests/responsive-check.mjs    # 19 pages × 6 breakpoints, overflow + console errors
node tests/interaction-check.mjs   # form, router, drawer, keyboard behavior
```

## Project map

```
src/
  content/            ← ALL product/FAQ/industry facts (Markdown + JSON, typed schemas)
    categories/       six product categories
    products/         product detail pages (one worked example: bottle-protection)
    industries/       industry blocks        faqs/  FAQ entries
  data/site.ts        company identity + contact config (null = shows "to confirm" chip)
  components/         reusable UI (header, footer, quote form, spec tables, chips…)
  layouts/Base.astro  SEO head, security-relevant meta, page frame
  pages/              routes (file-based; products/[category]/[product] is dynamic)
  scripts/            the only client JS: nav, homepage router, quote form (~2 KB gz)
  styles/             tokens.css (design tokens) + global.css (component system)
worker/                Cloudflare Worker (static assets + /api/quote); see DEPLOYMENT.md
public/_headers         CSP + security headers      public/brand/  approved logo files
tests/                  unit + function + post-build + responsive + interaction suites
docs/                   the full project record (see below)
```

## Documentation

| Doc | Contents |
|---|---|
| [01](docs/01-requirements-and-source-audit.md) | Requirements & source-material audit |
| [02](docs/02-architecture-comparison.md) | WordPress vs Astro comparison & recommendation |
| [03](docs/03-content-architecture.md) | Sitemap, content model, user journeys, page structure |
| [04](docs/04-design-system.md) | Design system & logo evaluation |
| [05](docs/05-content-gaps.md) | **Content gaps + everything needed from Molly** |
| [06](docs/06-deployment.md) | Deployment, environments, env vars, rollback |
| [07](docs/07-forms-and-email.md) | Quote form delivery, security, decisions |
| [08](docs/08-content-editing.md) | **Content editing guide (non-developers)** |
| [09](docs/09-cms-and-multilingual-plan.md) | Future CMS & multilingual plan |
| [10](docs/10-verification-report.md) | Test results, a11y & performance review |
| [11](docs/11-analytics-and-privacy.md) | Analytics recommendation & privacy documentation |

Environment variables: see [.env.example](.env.example) (never commit real values).

## Principles baked into the codebase

- **No invented facts.** Unverified values render as amber "to confirm" chips via one
  component; content marks them `confirmed: false`. Fix the fact, flip the flag.
- **Content is data.** Product information lives only in `src/content/` — adding a
  product is one Markdown file; pages, nav, sitemap, and schema follow.
- **Static by default.** One function endpoint is the entire server surface; the CSP
  allows only self + Turnstile; secrets exist only in environment variables.
- **Fail loudly.** The quote pipeline returns explicit errors with human fallbacks —
  a misconfigured or failing form never silently drops a lead.
