# 05 — Content-Gap Report & Information Needed from Molly

**Updated 2026-11-12** (Phase 3). Previous updates: 2026-11-10 (Phase 2 asset
integration — factory photos, certification fact cards, kraft + stretch categories
published; see `_asset-audit/PHASE2-IMPLEMENTATION-REPORT.md`), 2026-07-20
(questionnaire). Resolved items moved to the bottom. Unverified facts still render
as amber chips (now worded for customers: **"confirmed at quotation"** on spec
tables, **"being verified"** on FAQ answers, **"pending verification"** elsewhere) —
the internal enumeration is unchanged: search content for `[TO CONFIRM` and pages
for `<Tbd`.

## 🔴 Blocking — needed before launch

| # | Item | Where it lands |
|---|---|---|
| 1 | **Turnstile keys + Resend account** on `gzshuoyou.com` (~15-minute setup, docs/06) and DNS access to point the domain at Cloudflare Pages. | env vars |
| 2 | **Confirm `quotes@gzshuoyou.com`** (or another sender address) may be created for form delivery. | `QUOTES_FROM_EMAIL` |

## 🟠 High impact — launch possible, credibility suffers

| # | Item | Notes |
|---|---|---|
| 3 | ~~Product photography~~ **mostly RESOLVED** — product galleries live for 7 of 8 categories; factory photos published 2026-11-10 with the approved "produced at the Huizhou facility of Huizhou Kai Yi Chen…" attribution. Still open: **air bubble film** photos (none delivered — the category page shows a placeholder). | `air-bubble-film.md` |
| 3b | **High-res hero/banner shots** — delivered photos are 800×800 product shots; no wide hero imagery yet. | homepage hero, category heroes |
| 4 | **MOQ per product** — answered "later". | spec rows + FAQ `moq` |
| 5 | **Specs for the other five product lines** (cushion film, void fill, bubble film, edge protection, machines) — all "later". | `src/content/categories/*.md` |
| 6 | **Packing details** (pcs/carton, carton size, weight) — "later". | product `packagingShipping` |
| 7 | **Payment-terms clarification** — Molly wrote "100% payment before production". Published as stated (framed with the free-sample-first process), but worth confirming no deposit option exists for large orders. | FAQ `payment` |

## 🟡 Adds proof — publish when verified

8. Certifications — ~~publication blocked~~ **published 2026-11-10** as fact cards
(ISO 9001, CE/SGS machine verification, RoHS ×2) attributed to Huizhou Kai Yi Chen
as the certificate holder; raw scans stay out of the public build. Still open:
**GRS** stays unpublished until the appendix pages arrive and its full scope is
verified (`src/data/certifications.ts`, `published: false`) · 9. Business/export license numbers ·
10. Factory size, lines, staff, capacity · 11. Drop-test data · 12. Legal review of
privacy policy & terms + effective dates · 13. Column diameter options and valve type
(air column bags) · 14. Film made in-house vs converted ("later" — affects Manufacturing
page wording) · 15. Most-important-market ranking (left empty — decides the first
additional language) · 16. Spec-sheet PDFs once specs land.

## Open build decision

- **Rolls page:** Molly confirmed uncut air-column rolls are commonly bought → a
  dedicated `/products/air-column-bags/rolls/` product page is worth adding (roll specs
  are already published on the category page). Build when column/valve specs (#13)
  arrive so the page is more than the four confirmed rows.

## ✅ Resolved 2026-07-20 (questionnaire)

Legal name **"Shuoyou"** verified — license: Guangzhou Shuoyou Technology Co., Ltd. /
广州硕优科技有限公司 (logo regenerated, site renamed) · domain `gzshuoyou.com` · sales
email `mollyxu@gzshuoyou.com` · WhatsApp +86 181 3873 5008 · contact: Molly, Export
Sales Manager · registered address (Guangzhou) + factory (Huizhou) · founded 2012 ·
office hours Mon–Sun 8:30–22:00 CST · response time "within 12 hours" · lead time 7–15
days · samples free, buyer pays shipping, ~5 days · payment methods (T/T, Western Union,
PayPal, Pix, Alipay; 100% before production) · incoterms EXW/FOB/CIF/DAP/DDP/DDU ·
export markets Australia, Brazil, France, New Zealand · air-column film spec (PE+PA
70/30, 50–100 µm, roll widths 20–140 cm, lengths 50/300 m) · machine buyers = same
customers · rolls commonly bought.
