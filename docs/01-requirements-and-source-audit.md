# 01 — Requirements & Source-Material Audit

**Project:** Production website for Shouyou Packaging (Guangzhou Shouyou Technology Co., Ltd.), air-column protective packaging manufacturer.
**Date:** 2026-07-17 · **Auditor:** implementation phase (this build)

Every file in `molly-website/` was reviewed before decisions were made. This document records what exists, what is verified, what is unreliable, and what the build adopts or replaces.

---

## 1. Source inventory & assessment

| Source | What it is | Verdict for this build |
|---|---|---|
| `shuoyouv3.html` (+ copy in `references/`) | Original supplier homepage mockup, v3. Green/gold palette, single page, annotated with meta-notes to the site builder ("Website note: connect this form…"). | **Primary factual source** for products and business model. Design explicitly superseded. |
| `documentation/01…07-*.md` | A prior design phase (2026-07-13): information audit, architecture, brand guide, component library, page rationale, missing-info checklist, implementation notes. | High quality and internally consistent. **Adopted as design input after independent verification** (spot-checked against the mockup — claims hold). |
| `brand-strategy/brand-strategy.md` | Naming ("Shouyou Packaging" trade name), positioning, palette/typography rationale with WCAG contrast math. | Sound reasoning. **Adopted** (see design evaluation, doc 04). |
| `logo-concepts/`, `final-logo/` | 3 original logo directions; Concept A "Air Column Shield" produced as a full SVG/PNG set (horizontal/stacked/icon × color/dark/mono, favicon, outlined text). | Evaluated critically in doc 04. **Adopted** — it is original, category-communicating, robust at 16 px. |
| `website-concepts/` (A/B/C + evaluation) | 3 working homepage prototypes; final = B (Navy Industrial) + A's annotated diagram + C's "What are you shipping?" router. | Reasoning is buyer-driven and holds up. **Adopted.** |
| `final-website-design/` | 13 static HTML pages + `main.css` + `main.js` + page-generator scripts. | **Design spec, not production code.** Good IA/copy/a11y; but: string-concatenation page generators, duplicated header/footer (index vs generator), flat `.html` URLs, demo-only form, no sitemap/robots/canonicals/OG, Google-hosted fonts, no build pipeline, content hard-coded in markup. Rebuilt properly in Astro. |
| `mobile-designs/` (26 PNGs) | Full-page captures of all 13 pages at 1280 px and true 375 px. | Visual reference for layout parity. Reviewed. |
| `assets/design-tokens.json` | Machine-readable brand tokens (colors incl. CMYK, type scale, radii, breakpoints). | **Adopted** as the source for the CSS custom-property token sheet. |
| `content/seo-and-content-guidelines.md` | Titles, meta, keyword map, schema plan, image rules, copy rules. | **Adopted and extended** (canonicals, OG, sitemap, robots were missing). |
| Two PDFs (`…Presentation.pdf`, `…Design-Proofs.pdf`) | Print renders of `documentation/brand-presentation.html` and the page captures (cover: `design-proofs-cover.html`). Same content as the HTML/PNG sources reviewed above. | Reference only; no unique facts. |
| `assets/generate-logos.js`, `capture.js`, `build-pages*.js` | Prior session tooling (logo rendering, screenshots, page generation). | Not needed by the new build; left untouched. |

## 2. Confirmed company information (all of it)

- **Legal name (per brief):** Guangzhou Shouyou Technology Co., Ltd. — ⚠️ the original mockup consistently spells it "**Shuoyou**". Unresolved conflict; brief treated as authoritative; **must be checked against the business license before launch** (affects logo, domain, legal footer).
- **Trade name (prior-phase recommendation, adopted):** Shouyou Packaging.
- **Location:** Guangzhou, China (from the legal name; no street address exists in any source).
- **Business model:** factory-direct, export-oriented B2B manufacturer of air-column / inflatable protective packaging. Supports custom sizes, OEM printing, samples before bulk, machine after-sales support *(capability claims from the company's own mockup copy — plausible, publishable as capabilities, but each is on the confirm list)*.
- **Sales contact:** "Molly" (folder name + mockup line "so Molly does not have to chase details"). Name/title unconfirmed.

## 3. Confirmed product lines (the complete catalog — nothing else may be added)

From the mockup, consistently presented; adopted as the six categories:

1. **Air column bags** — bottles, electronics, cosmetics, glassware, fragile export goods; custom sizes; multi-column; samples. *(Flagship — the company's own lead product. Air-column rolls/uncut material belong to this line.)*
2. **Air cushion film** — roll film inflated on demand; wrapping, carton filling; roll specs/thickness/machine matching.
3. **Void fill air bags** — fast-fill pillows for e-commerce parcels, warehouses, 3PL stations.
4. **Air bubble film** — inflatable bubble cushioning; bubble size / film width / roll length options.
5. **Edge & corner protection bags** — inflatable guards for boxed products, panels, furniture parts.
6. **Air cushion machines** — machines producing pillows/cushion film at the packing station; setup support, film matching, after-sales.

**Applications named in sources:** bottles/glass, electronics, cosmetics, shoes & apparel, e-commerce parcels/3PL, cartons/warehouse, panels/furniture edges, appliances, automotive parts (last two appear in the prior design's industries grid as reasonable extensions of "panels/fragile goods" — kept, since they describe applications of the confirmed products rather than new product claims, and carry no invented facts).

## 4. What does NOT exist anywhere (never invent)

- **No numeric specifications:** no materials (PA+PE ratios), thicknesses, column diameters, valve types, roll dimensions, machine models/speeds/voltages.
- **No commercial terms:** MOQs, lead times, sample cost/policy, payment methods, incoterms, response-time commitment.
- **No contact data:** no email, phone, WhatsApp, WeChat, address, domain.
- **No proof assets:** no photography (the single highest-impact gap), no certifications, no factory size/capacity/staff, no founding year, no export-country list, no customers/testimonials, no test data.
- **No Chinese company name / characters** (blocks the 守 "protect" naming story).

> **RESOLUTION (2026-07-20):** the company's returned questionnaire confirms the business
> license reads **"Guangzhou Shuoyou Technology Co., Ltd." (广州硕优科技有限公司)** — the
> original mockup's spelling was correct and the project brief's "Shouyou" was the error.
> The site, logo, and docs now use **Shuoyou**; sections below preserve the original
> audit wording as history.

## 5. Contradictions & unreliable items

| Item | Details | Handling |
|---|---|---|
| Shouyou vs Shuoyou | Brief vs mockup spelling. | Shouyou everywhere; top item on the blocking list. |
| Capability claims (custom sizes, OEM, samples, machine after-sales) | Only source is the company's own marketing mockup. | Published as capabilities (they define the business model) but listed for confirmation; no numbers attached. |
| "Molly" | Inferred from folder + one mockup line. | Used only in internal docs; the site says "our sales team" until confirmed. |
| Prior mockup design (green/gold, hexagon monogram) | Mockup itself calls the palette derived from a "contact card" nobody has. | Rejected by the prior phase with sound reasoning; rejection upheld. |

## 6. Requirements adopted for the build

Functional: 13-page IA + 404; reusable product page system driven by content collections; quote-request form with server-side validation, Turnstile, rate limiting, email delivery via provider; SEO (meta/OG/canonical/sitemap/robots/schema); security headers; WCAG 2.2 AA; Core Web Vitals; multilingual-ready structure; English-only launch content.
Non-functional: static-first Astro + TypeScript, GitHub + Cloudflare Pages, no database, no admin panel, content in structured files, secrets only in env vars.

## 7. Placeholder policy (carried over, enforced in the build)

Every unverified fact renders as a visible amber "to confirm" chip via one shared component (`Tbd.astro`) — searchable in content by the string `[TO CONFIRM` and in code by `<Tbd`. Nothing unverified appears as prose. The consolidated list of what Molly must provide is `docs/05-content-gaps.md`.
