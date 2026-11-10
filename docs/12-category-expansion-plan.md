# 12 — Category Expansion Plan: Kraft Paper & Stretch Film/Tape (NOT YET PUBLIC)

Molly's 2026-11 asset delivery included two product lines that are **not** in the
six-category catalog. Photography already exists in
`_asset-audit/extracted/3-kraft-paper-packing-material/` and
`4-pallet-stretch-film-and-packing-tape/`. Per the Phase 1 brief these are **prepared
but not added to the public catalog** until Molly approves the expansion.

## Proposed category 7 — Kraft Paper Packaging (`kraft-paper-packaging`)

- **Content model:** existing `categories` schema fits as-is (name, order: 7,
  shortDescription, art: needs a new `kraft` SVG key in `ProductArt.astro`, formats,
  applications, advantages, specs, faqs, image + photos).
- **Sub-products photographed:** honeycomb wrap rolls (19 imgs), honeycomb sleeves (4),
  kraft air pillows / kraft-faced cushion film (7), kraft mailer bags (5).
- **Gallery structure:** category image = honeycomb roll; photos = sleeve, kraft pillow,
  mailer bag (one per sub-product). If Molly wants depth, each sub-product follows the
  `products/` pattern later (as bottle-protection does for air columns).
- **Positioning:** fits the existing sustainability-adjacent story carefully — paper is
  curbside-recyclable, but make **no** recycled-content or FSC claims (no documentation).

### Missing before launch (checklist for Molly)
- [ ] Paper grammage (g/m²) options and roll widths/lengths
- [ ] Honeycomb cell size(s)
- [ ] Mailer bag sizes
- [ ] Kraft air pillow / cushion film material spec (paper + inner film?)
- [ ] MOQ and lead time (same 7–15 d?)
- [ ] Any FSC / recycled-content documentation (else no such claims)
- [ ] English product names Molly wants (avoid machine-translated terms)

## Proposed category 8 — Pallet Stretch Film & Packing Tape (`stretch-film-and-tape`)

- **Content model:** same schema; art: new `stretch` key (or reuse `film-roll`).
- **Sub-products photographed:** clear stretch film (7 imgs incl. WeChat-named files to
  rename), black stretch film (4), clear packing tape (4), "fragile" printed tape (4).
- **Gallery structure:** category image = clear stretch film roll; photos = black film,
  clear tape, fragile tape.
- **Caution:** two clear-tape images have supplier-style compositions
  (`8d2c60ac….jpg`, `a99faab6….jpg`) — verify they are Molly's own photos before use.
- **Nav placement (both categories):** appended to the products dropdown and the
  homepage card grid (grid is `auto-fill`, accepts 7–8 cards; "Six product lines"
  headline in `index.astro` and any "six" copy must be updated at the same time —
  grep for `Six product lines` and `six categories`).

### Missing before launch (checklist for Molly)
- [ ] Film gauge (µm), roll width/length, core size; pre-stretch rating if claimed
- [ ] Machine vs hand rolls
- [ ] Tape: material (BOPP?), thickness, adhesive, widths, custom printing options
- [ ] MOQ and lead time
- [ ] Confirm these are made/supplied by the same factory (affects sourcing wording)

## Effort estimate once approved

Each category ≈ one content file + one ProductArt SVG + photo optimization (sources
already audited) + nav/homepage copy touch-ups + verify run. No template work — the
Phase 1 category photo/gallery support covers them.
