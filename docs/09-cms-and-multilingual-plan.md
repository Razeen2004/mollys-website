# 09 — Future Expansion: CMS & Multilingual

Both expansions were designed for from day one; neither requires rebuilding the site.

## Adding a lightweight CMS (when GitHub editing becomes a burden)

Because all content is Markdown/JSON with typed schemas, a **git-based CMS** can be
layered directly on the existing files — no migration, no database, no rebuild:

- **Recommended: Pages CMS or Decap CMS** — a config file maps the existing collections
  (categories, products, industries, faqs, site config) to friendly web forms; editors
  log in, edit, save → the CMS commits to git → the normal build/deploy runs, tests
  included. Cost: one config file (~150 lines) + an auth provider. Keystatic is the
  more polished alternative if a React-based admin UI is preferred.
- What stays identical: URLs, components, build, hosting, the `confirmed` placeholder
  system (surfaced as a checkbox field in the CMS).
- Trigger for doing this: Molly's team wants to edit weekly without touching GitHub, or
  more than ~2 people edit content.

## Adding languages

The launch is deliberately English-only (no verified translations exist — machine
translation of business copy is prohibited by the content rules). The structure is
already i18n-ready:

1. **Routing** — `astro.config.mjs` already declares `i18n` with
   `prefixDefaultLocale: false`. Adding `'es'` to `locales` enables `/es/…` URLs while
   every English URL stays put.
2. **Content** — collections gain locale subfolders
   (`src/content/categories/es/*.md`); pages resolve entries by locale with an
   English fallback. UI strings (nav labels, form labels, buttons) are few and
   centralized in components — extract to `src/data/i18n/<locale>.ts` when the first
   locale lands.
3. **Metadata** — `Base.astro` gets `hreflang` alternates generated from the locale
   list; the sitemap integration emits localized URLs automatically.
4. **Forms** — field labels/error messages translate with the UI strings; the function
   is language-agnostic.
5. **Process rule** — only human-reviewed translations ship. A native-speaker review is
   part of the definition of done for each locale.

Priority order should come from Molly's actual export markets (see the questions list
in docs/05). Spanish and German are typical first candidates for EU-facing packaging
suppliers, but that is a business decision, not a technical one.
