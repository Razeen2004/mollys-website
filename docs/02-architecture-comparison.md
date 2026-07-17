# 02 — Architecture Comparison: Astro Static vs WordPress

**Decision required:** custom static site (Astro + TypeScript on GitHub + Cloudflare Pages) vs WordPress.
**Date:** 2026-07-17

The user's preliminary preference is Astro. This comparison challenges that honestly, criterion by criterion, against this project's actual facts: ~14 pages, 6 product lines (1 worked detail page today, more later), rare content changes, one conversion form, international B2B audience, and — critically — most product facts (specs, MOQs, photos) **do not exist yet** and will arrive in batches from the factory.

## Criterion-by-criterion

| Criterion | Astro static | WordPress | Winner |
|---|---|---|---|
| **Update frequency** | Site changes rarely (stated). Updates = edit a Markdown/JSON file, push; Cloudflare rebuilds in ~1 min. No idle-maintenance cost between updates. | WordPress's core value — instant browser editing — is amortized over updates that mostly won't happen. Meanwhile core/plugin/theme updates are needed *weekly* whether or not content changes. | **Astro** — WP inverts the cost: the site that never changes still demands constant attention. |
| **Number of products** | 6 categories, low tens of products at most. Content collections with a typed schema handle this trivially; no query layer needed. | WooCommerce or a CPT plugin is heavy machinery for a catalog this size with no cart/checkout (quotes only). | **Astro** |
| **Product-page requirements** | Rich structured fields (sizes, materials, MOQ, FAQs, related products) with *optional* sections → a Zod-typed collection schema renders only present fields; type errors at build time. | Needs ACF (Advanced Custom Fields) or similar; field definitions live in plugin config; optional-field rendering logic in PHP templates; no compile-time checking. | **Astro** — typed schema is exactly this requirement. |
| **Quote form** | One Cloudflare Pages Function: validation, Turnstile verify, rate limit, transactional email. ~200 lines we fully control; no plugin attack surface. | Contact Form 7/WPForms/Gravity — fast to set up, but form plugins are the #1 WordPress exploit vector, and SMTP delivery still needs configuration + a plugin. | **Astro** (WP is faster to click together; Astro is safer and equally capable) |
| **Multilingual readiness** | Astro i18n routing is first-class: `/es/…` locales, `hreflang`, per-locale content folders. Translations reviewed in git before publishing. | WPML/Polylang are mature and let a non-developer translate in the admin. If Molly's team will self-serve translations, WP genuinely wins this criterion. | **WP slightly** — but launch is English-only and translations must be human-reviewed anyway, which fits the git workflow. |
| **SEO** | Full control of every tag, JSON-LD, sitemap, robots, redirects; nothing injected we didn't write. | Yoast/RankMath are excellent but add markup, upsell notices, and another update stream. Parity at best. | **Tie / Astro** (control, no plugin bloat) |
| **Performance** | Static HTML on Cloudflare's edge, near-zero JS, self-hosted fonts. LCP is basically TTFB + image. CWV green by construction. | Achievable only with caching plugins + tuned hosting; typical plugin stacks ship 100s of KB of JS/CSS. The audience (buyers on varied networks worldwide) feels this. | **Astro decisively** |
| **Security** | No server runtime, no admin login, no database → the classic WP attack surface simply doesn't exist. One function endpoint to protect. | 43% of the web; the most attacked CMS on earth. A rarely-updated B2B site is the classic hacked-WP profile: stale plugins, forgotten admin accounts. Requires ongoing patching discipline the company doesn't have. | **Astro decisively** — this criterion alone nearly decides the project. |
| **Hosting & deployment** | Cloudflare Pages free tier: global CDN, previews per PR, rollback = redeploy previous build, custom domain, functions included. $0/mo. | Managed WP hosting $10–40/mo forever, plus backups, staging, and a party responsible for updates. | **Astro** |
| **Ongoing maintenance** | Dependencies: Astro + a handful of dev deps. `npm audit` in CI; even if never updated, a static site keeps working and stays safe (only the one function needs care). | Unpatched WP = compromise within months. Someone must own updates for the site's lifetime. | **Astro** |
| **Ease of editing content** | Non-technical editing = editing Markdown/JSON on GitHub's web UI (fill-in-the-blanks with the editing guide provided) or emailing the developer. Honest cost: **this is Astro's real weakness.** | Admin UI, WYSIWYG, media library — genuinely better for a non-technical owner making frequent unassisted edits. | **WordPress** — but weigh against actual frequency: rare, batch-style updates (add specs when the factory confirms them). |
| **Long-term ownership** | A folder of Markdown + components in a git repo. Any web developer (or a future CMS) can take it over; content is portable by definition. | Content lives in MySQL; portability via export tools; theme/plugin lock-in common; ownership means owning the update treadmill. | **Astro** |
| **Non-technical editor requirement** | Mitigations: (a) GitHub web editing with a step-by-step guide, (b) structure is CMS-ready — Decap/Pages CMS/Keystatic can be layered on the same Markdown files later **without rebuilding the site** (see docs/09). | Native strength. | **WordPress today; Astro closes the gap when needed.** |

## Where WordPress would genuinely win

Recommend WordPress if any of these were true: (1) Molly's team will edit weekly without any developer; (2) dozens of products with frequent price/spec churn; (3) self-serve multilingual editing by non-developers at launch; (4) blog-driven content marketing as the core strategy. **None applies.** The site is a stable brochure + one form; edits arrive as occasional batches of confirmed facts.

## Recommendation (firm)

**Astro + TypeScript, static output, GitHub + Cloudflare Pages, one Pages Function for the quote form.**

Decisive factors, in order:
1. **Security-vs-maintenance profile.** A rarely-updated site must be safe *while neglected*. Static output is; WordPress is the opposite.
2. **Performance for international buyers** is structural, not tuned.
3. **The content problem is a data problem** — typed content collections with optional fields and visible `[TO CONFIRM]` placeholders match the "facts arrive in batches" reality better than a WYSIWYG box.
4. **Cost of being wrong is low.** Content lives in Markdown/JSON; if editing needs ever grow, a git-based CMS (Decap/Keystatic) bolts onto the same files — documented in the expansion plan. Migrating a hacked or slow WordPress site the other way is far more expensive.

Also per the brief: no Next.js (no server-state/app logic to justify it), no database (content is files; submissions go to email), no auth (nothing to log into), no large CMS at launch (structure kept CMS-ready instead).
