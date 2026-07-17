# 03 — Sitemap, Content Model, User Journeys & Page Structure

## 1. Final sitemap (evaluated against the proposed one)

The brief's 13-item sitemap maps 1:1 onto the build with two refinements: **Quality Control merges into Manufacturing & Quality** (there is no verified QC data to carry a standalone page — splitting it would create a thin page of placeholders; it gets its own section + anchor `/manufacturing/#quality` and can be split out when real QC data lands), and **product URLs are two-level** so future products nest cleanly.

```
/                          Home
/products/                 Product overview (routes buyers to categories)
/products/[category]/      6 category pages (air-column-bags · air-cushion-film ·
                           void-fill-air-bags · air-bubble-film ·
                           edge-corner-protection · air-cushion-machines)
/products/[category]/[product]/   Product detail (worked example:
                           /products/air-column-bags/bottle-protection/)
/custom-packaging/         The differentiator: dims → design → sample → bulk
/industries/               8 application blocks with anchors (#electronics, #bottles…)
/manufacturing/            Manufacturing & Quality (QC = #quality)
/about/                    Legal identity, how we work with export buyers
/faq/                      Grouped by buying stage
/request-quote/            PRIMARY CONVERSION PAGE
/contact/                  All channels + legal address block
/privacy-policy/  /terms/  Legal
/404                       Helpful 404 (search paths back to products/quote)
```

Trailing-slash canonical URLs; English at root now, locales (`/es/…`) addable later without moving English URLs (Astro i18n `prefixDefaultLocale: false`).

## 2. Content model (Astro content collections, Zod-typed)

Content lives in `src/content/` — no product facts in components. Optional fields render only when present.

- **`categories/*.md`** — name, slug, order, shortDescription, overview (body), heroDiagram key, applications[], advantages[], specGroups[] (label/value/confirmed flag), formats[], faqs[], related[], seo. `confirmed:false` values render as amber chips.
- **`products/*.md`** — name, category ref, shortDescription, body (overview), gallery[] (with alt + `placeholder:true` until photos exist), sizes/materials/thickness/colors/customization/applications/advantages (all optional), specs[] (label/value/confirmed), packagingShipping, moq, sampleAvailability, leadTime (all optional+confirmed-flagged), faqs[], related[], seo.
- **`industries/industries.json`** — 8 entries: name, anchor, icon key, risk (failure mode), recommendation, productLinks[].
- **`faqs/*.md`** — question, group (products|ordering|customization|shipping), answer body, `confirmed` flag, order. FAQPage schema is emitted **only** for confirmed entries.
- **`site.ts`** (single config object) — trade/legal names, contact placeholders (email/WhatsApp/address as `null` until confirmed → components render chips), nav, social, domain.

Adding a product later = add one Markdown file; category pages, nav counts, sitemap, related-product lists, and schema update at build time.

## 3. User journeys (drive the IA)

1. **Procurement manager comparing 5 suppliers (primary).** Lands on home/category from search → 10-second legitimacy scan (real manufacturer? right product?) → checks specs/customization → Request a Quote with product context. Every category/detail page must answer: fits my item? what do I send? can they customize? how do I get a price/sample?
2. **First-time importer who doesn't know the vocabulary.** Searches "how to ship wine bottles" or lands on home → "What are you shipping?" router → recommendation → quote form with product-type pre-selected (`?product=` param) → "good first message" example lowers the writing barrier.
3. **Technical buyer validating capability.** Home → Manufacturing & Quality → Custom Packaging process → About (legal identity) → Contact/Quote. Needs honesty signals: process detail, explicit "published only when verified" stance.
4. **Mobile WhatsApp-native buyer.** Any page → sticky mobile bar (WhatsApp · Quote) → one-thumb conversion. WhatsApp links activate once the number exists (placeholder chips until then).

Conversion hierarchy: Request a Quote (orange, once per viewport) → Request a Sample / Send Dimensions (secondary) → WhatsApp (persistent utility).

## 4. Wireframe-level page structure

- **Home:** hero (eyebrow: what+where · H1 outcome promise · sub: products+buyers · CTA pair · 4 fact pills) → annotated air-column diagram (hero figure) → trust band (4 verifiable capabilities) → "What are you shipping?" router (4 tiles + live answer panel) → 6 category cards → custom process (6 steps) → industries grid (8) → manufacturing teaser + honesty note → quote section (form + good-first-message example) → footer.
- **Products:** intro → "you ship X → start with Y" comparison table → 6 rich category cards → not-sure CTA → quote band.
- **Category:** breadcrumb → intro + format pills → anatomy/benefits → spec table (confirmed vs chip) → applications → category FAQ → related → quote band (category-tagged CTA).
- **Product detail:** breadcrumb → gallery (placeholder shot list until photos) → benefit intro + fact pills → dual CTA (Quote / Sample) → spec table → customization → suitable-for → packing/MOQ/lead-time rows (chips) → product FAQ → related → quote band.
- **Custom Packaging:** "three numbers start every design" (L×W×H diagram) → 6-step process → what to send checklist → design capabilities → sample gate → CTA "Send Us Your Product Dimensions".
- **Industries:** 8 blocks: failure mode → recommended products → contextual CTA; anchor IDs for marketing links.
- **Manufacturing:** process walk with QC checkpoints (#quality) → equipment/facts "published when verified" checklist → photo shot list → CTA.
- **About:** legal identity block → what we make → how we work with export buyers → honest claims table → CTA.
- **FAQ:** 4 groups, native `<details>`, chip-marked unconfirmed answers → quote band.
- **Request a Quote:** 2-column: form (3 required fields only: name/email/country; everything else assists) + sidebar (what happens next, WhatsApp fallback, example message).
- **Contact:** channels grid (chips until confirmed) → legal name/address block → link to quote form.
- **Privacy/Terms:** drafted for a no-tracking B2B site, `[LEGAL REVIEW]` flags, effective-date placeholder.
- **404:** short apology → links to products/quote/contact.

## 5. SEO / intent mapping

Per prior keyword research (verified sensible): each head term owns exactly one page — *air column bag manufacturer* → home; *air column bags* (+custom/factory) → category; *bottle/wine air column bags* → detail; *inflatable protective packaging* → products; long-tail buying questions → FAQ/industries. Supplier-intent modifiers (manufacturer, factory-direct, OEM, MOQ, sample) used only where factual.
