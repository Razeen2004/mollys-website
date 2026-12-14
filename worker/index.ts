/**
 * Worker entry point. Static pages and assets are served by Cloudflare's
 * static-assets layer without invoking this code (see `run_worker_first` in
 * wrangler.jsonc). Only /api/* reaches the Worker, which keeps usage far
 * below Workers Free limits.
 */
import { handleQuoteRequest, type QuoteEnv } from './quote';

interface Env extends QuoteEnv {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/quote' || pathname === '/api/quote/') {
      return handleQuoteRequest(request, env);
    }
    if (pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Not found.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
