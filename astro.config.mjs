// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * SITE_URL must be set to the real production domain before launch
 * (see docs/05-content-gaps.md — the domain is an unresolved blocking item).
 * The fallback below is a deliberate placeholder, not a real domain.
 */
const SITE_URL = process.env.SITE_URL ?? 'https://shouyou-packaging.example.com';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  output: 'static',
  i18n: {
    // English-only at launch; additional locales become /es/…, /de/… without
    // moving any English URL (see docs/09-cms-and-multilingual-plan.md).
    defaultLocale: 'en',
    locales: ['en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      // Legal pages are reachable but not sitemap-worthy.
      filter: (page) => !page.includes('/privacy-policy/') && !page.includes('/terms/'),
    }),
  ],
  build: {
    // Keep styles as external files so the CSP can stay `style-src 'self'`
    // (no 'unsafe-inline').
    inlineStylesheets: 'never',
  },
  vite: {
    build: {
      // Never inline scripts/assets: inline <script> would violate the
      // strict CSP (script-src 'self', no 'unsafe-inline') in _headers.
      assetsInlineLimit: 0,
    },
  },
});
