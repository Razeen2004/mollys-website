import type { APIRoute } from 'astro';

/**
 * robots.txt is generated so the sitemap URL always matches the configured
 * SITE_URL. Preview/non-production builds additionally disallow everything
 * (belt to the per-page noindex suspenders).
 */
export const GET: APIRoute = ({ site }) => {
  const isProduction = process.env.DEPLOY_ENV === 'production';
  const body = isProduction
    ? `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`
    : `User-agent: *\nDisallow: /\n`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
