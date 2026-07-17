# 05 — Content-Gap Report & Information Needed from Molly

Every unverified fact on the site renders as an amber **"to confirm"** chip. To enumerate
them: search content files for `[TO CONFIRM` and components/pages for `<Tbd`. Replacing a
gap = edit the file listed, flip `confirmed: true` or fill the `null` field — nothing else
changes.

## 🔴 Blocking — the site cannot launch without these

| # | Item | Where it lands |
|---|---|---|
| 1 | **Legal-name spelling: "Shouyou" vs "Shuoyou"** — check the business license (EN + CN). The brief says Shouyou; the original mockup consistently said Shuoyou. Affects logo wordmark, every page, domain choice, invoices. | `src/data/site.ts` → `legalNameConfirmed`, logo regeneration if wrong |
| 2 | **Domain name** — canonicals, sitemap, robots, OG URLs all derive from it. | `SITE_URL` env var |
| 3 | **Sales email on the company domain** | `src/data/site.ts` → `salesEmail`, `SALES_EMAIL` env var |
| 4 | **WhatsApp number** (with country code) — header, footer, sticky bar, quote sidebar, contact page all activate automatically. | `src/data/site.ts` → `whatsappNumber` |
| 5 | **Turnstile keys + Resend account** on the confirmed domain (15-minute setup, see docs/06). | env vars |

## 🟠 High impact — launch possible, credibility suffers

| # | Item | Where it lands |
|---|---|---|
| 6 | **Product photography** — the single highest-impact missing asset. Exact shot lists are printed inside every photo placeholder on the site (product: inserted/flat/valve/carton; factory: sealing, inflation test, QC, warehouse). | `src/content/products/*.md` gallery + page placeholders |
| 7 | Registered + factory address | `site.ts` → `address` |
| 8 | Sales contact name & title — confirm "Molly" | About/Contact copy |
| 9 | Per-product specs: film material/composition, thickness options, column diameters, valve types, roll dimensions, machine models/speeds/voltage/warranty | `src/content/categories/*.md`, `products/*.md` spec rows |
| 10 | MOQ per product and lead times | same files, `moq`/`leadTime` |
| 11 | Sample policy (cost, shipping, timeline) | `sampleAvailability` rows + FAQ `samples` |
| 12 | Payment methods/terms and supported incoterms | FAQ `payment`, `shipping-terms` |
| 13 | Committed response time (e.g. "within 12 hours") — a trust lever | `site.ts` → `responseTime` |

## 🟡 Adds proof — publish when verified, never before

14. Founding year (`site.ts` → `foundedYear`) · 15. Factory size, lines, staff, capacity ·
16. Export markets actually served · 17. Certifications **with certificate scans** ·
18. Chinese company name + characters (unlocks the 守 "protect" brand story) ·
19. Business/export license numbers · 20. Drop-test or protection-test data ·
21. Office hours · 22. Legal review of privacy policy & terms + effective dates ·
23. Spec-sheet PDFs per product (template possible once #9 lands).

## Questions for Molly (beyond fill-in facts)

- Which markets matter most (affects future locale order: ES? DE? AR?)
- Are air-column **rolls** ordered often enough to deserve their own product page?
- Does the factory make the film in-house or convert purchased film? (Manufacturing page wording)
- Which existing customers, if any, may be named or quoted? (None are used today.)
- Should machine sales target the same buyers or a separate audience? (Affects nav priority.)
