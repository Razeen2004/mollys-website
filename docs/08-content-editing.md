# 08 — Content Editing Guide (for non-developers too)

All words and product facts live in **content files**, not in page code. Anyone can edit
them on GitHub's website (pencil icon → edit → "Propose changes") — a preview URL is
generated automatically, and merging publishes in about a minute. Nothing here requires
running code locally.

## Where everything lives

| To change… | Edit… |
|---|---|
| Contact details, brand/legal names, response time | `src/data/site.ts` (one small, commented file) |
| A product category's text, specs, FAQs | `src/content/categories/<category>.md` |
| A product detail page | `src/content/products/<product>.md` |
| Industry blocks | `src/content/industries/industries.json` |
| FAQ page questions | `src/content/faqs/faqs.json` |
| Homepage hero wording | `src/pages/index.astro` (top section — text is plainly visible) |

## The "to confirm" system (important)

Unverified facts are stored like this:

```yaml
- label: Film thickness options
  value: '[TO CONFIRM — available micron range]'
  confirmed: false
```

When the factory confirms a fact, replace the value **and** flip the flag:

```yaml
- label: Film thickness options
  value: '50 / 60 / 75 / 85 micron'
  confirmed: true
```

The amber chip disappears automatically. **Never** set `confirmed: true` without a
verified value, and never delete a row to hide a gap — delete it only if the claim
itself is being withdrawn. FAQs work the same way (`"confirmed": true` in
`faqs.json` also enables that entry in the FAQ structured data Google reads).

## Filling in contact details

`src/data/site.ts` — replace `null` with the real value, keeping the quotes:

```ts
salesEmail: 'sales@shouyoupackaging.com',
whatsappNumber: '+8613800000000',
address: '…full registered address…',
responseTime: 'within 12 hours',
```

Every page updates at once: header, footer, sticky bar, contact page, quote sidebar.
WhatsApp links appear automatically once `whatsappNumber` is set.

## Adding a new product page

1. Copy `src/content/products/bottle-protection.md` to a new file, e.g.
   `electronics-protection.md` (the filename becomes the URL).
2. Set `category:` to one of the six category IDs, rewrite the fields, delete optional
   sections that don't apply (they simply won't render).
3. Done — the category page, sitemap, and structured data pick it up at build.

## Adding photos (when photography arrives)

1. Put optimized images in `public/images/` (WebP/AVIF ≤ ~200 KB, descriptive kebab-case
   names like `air-column-bag-wine-bottle-750ml.webp`).
2. In the product's `gallery:` entry set `src: /images/<file>` and `placeholder: false`,
   and write honest `alt` text describing what a buyer needs to know.
3. The dashed placeholder frame is replaced by the real photo.

## Safety net

Every proposed change runs the full test suite (`npm run verify`) in the deploy build —
a typo that breaks the site fails the preview build instead of going live. If a field
name is wrong, the build error names the file and line.
