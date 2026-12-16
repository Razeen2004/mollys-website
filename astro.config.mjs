// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Production domain confirmed by the company (2026-07-20): gzshuoyou.com.
 * SITE_URL env var still wins (e.g. for staging on another host).
 */
const SITE_URL = process.env.SITE_URL ?? 'https://www.gzshuoyou.com';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  output: 'static',
  i18n: {
    // English at the root (unchanged URLs); Simplified Chinese under /zh/.
    defaultLocale: 'en',
    locales: ['en', 'zh'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      // Legal pages are reachable but not sitemap-worthy.
      filter: (page) => !page.includes('/privacy-policy/') && !page.includes('/terms/'),
      i18n: { defaultLocale: 'en', locales: { en: 'en', zh: 'zh-CN' } },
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
