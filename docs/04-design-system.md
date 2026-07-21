# 04 — Design System & Logo: Evaluation and Final Direction

The folder contains a complete prior identity ("Engineered Air"). Per the brief it was **evaluated critically, not automatically adopted**. Verdict: adopt with targeted fixes — it is original work with documented rationale that satisfies every design requirement in the brief; replacing it would discard sound decisions to be different, not better.

## 1. Logo — evaluation

**Candidate:** Air Column Shield (shield body = vertical air columns + teal valve strip; Archivo wordmark "Shouyou / PACKAGING", outlined text; full SVG/PNG set incl. dark/mono/favicon variants).

Checked against the brief's criteria: works at 16 px (striped-shield silhouette survives — verified in `concepts-preview.html` renders); one-color reproduction (mono black/white files exist, no gradients/opacity); communicates category + protection simultaneously (columns = the product's actual anatomy, shield = the promise); avoids the long legal name in the lockup (trade name "Shouyou Packaging", legal name in footer/contact/legal — exactly what the brief asks). Two runner-up concepts (SY monogram, cushioned cube) were correctly rejected: genre-crowded and weak at small sizes respectively.

**Weakness acknowledged:** shields are a common shape in security branding; the column fill is the distinguishing feature. Acceptable — no packaging competitor found using column-fill shields in the prior evaluation.
**Risk carried → realized and resolved (2026-07-20):** the license confirmed the spelling is **"Shuoyou"**, so the full logo set was regenerated with the corrected wordmark (same mark, same geometry) into `molly-website/final-logo-shuoyou/`; the site uses those files. The original `final-logo/` set is retained as history only.

**Decision: adopt** (with the corrected wordmark).

## 2. Palette & typography — evaluation

Navy `#16406E` / Air Teal `#0E7490` / Signal Orange `#C2410C` CTA on white/cloud: matches the industrial-B2B expectation the audience trusts, avoids the rejected green/gold (organic-food connotation) and dark-neon (startup) directions, and the documented contrast pairs pass AA (navy/white 9.4:1, ink/white 14.8:1, white/orange 4.9:1). Archivo (headings) + Inter (body/UI): open-source, variable, Latin-Extended, credible industrial voice; tabular numerals for spec tables.

**Fix applied in this build:** the prior design loaded fonts from Google's CDN — replaced with **self-hosted subsetted woff2** (`@fontsource-variable`) for privacy (no third-party request), CSP strictness, and CLS/performance.

**Decision: adopt.** `assets/design-tokens.json` is transcribed into `src/styles/tokens.css` as CSS custom properties (single source of design truth in the codebase).

## 3. Component & motif system

Adopted from the prior system, rebuilt as Astro components: column-rhythm motif (decorative only, never behind body text) · one orange CTA per viewport · secondary = navy outline, tertiary = teal link · amber `Tbd` chip component for every unverified fact · spec tables with confirmed/unconfirmed rows · photo-placeholder frames carrying the required shot list · WhatsApp green only as an icon chip · cards radius 10–16 px, shadow `0 10px 28px rgba(11,36,64,.09)` · focus-visible rings 2px teal offset · reduced-motion: all transitions disabled.

States covered: hover (nav, cards, buttons), focus (visible rings everywhere), loading (form submit button busy state), success (form success panel, focus moved to it), error (field-level messages + `aria-invalid` + focus to first error; form-level delivery-failure banner with WhatsApp/email fallback).

## 4. Responsive strategy

Mobile-first CSS; layout adaptation (not shrinkage): nav → drawer ≤1080px; sticky WhatsApp/Quote bar ≤760px; hero 2-col → stacked; card grids 3→2→1; spec tables → definition-list stacking on narrow screens; form 2-col → 1-col; footer 4-col → accordion-free stack. Verification matrix: 360, 390, 768, 1024, 1280, 1600 px (small mobile → wide desktop).

## 5. Imagery

No stock photos implying they show this factory (prohibited). Until real photography arrives: annotated SVG diagrams (hero, anatomy) + labeled placeholder frames listing the exact required shot. Photo treatment rules (straight-on, documentation style, navy scrim for text overlays) carried from the brand guide for when photos land.
