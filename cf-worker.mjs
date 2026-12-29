// Worker entry for the public preview (Commission 2391). It wraps the OpenNext worker for one reason: the preview
// moved from tallowmere-headless.luis-gallego.workers.dev to tallowmere.grafica.group, and the old address must
// redirect, files included. wrangler.jsonc sets `run_worker_first: true`, so every request reaches this code; a
// request on a *.workers.dev host gets a 301 to the same path and query on the new host. On any other host the
// order Cloudflare used before is kept: a static file when one matches, else the Next server.
// @ts-expect-error: resolved by wrangler build
import openNext from './.open-next/worker.js';
// @ts-expect-error: resolved by wrangler build
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

export const NEW_ORIGIN = 'https://tallowmere.grafica.group';

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname.endsWith('.workers.dev')) {
      return new Response(null, {
        status: 301,
        headers: { Location: NEW_ORIGIN + url.pathname + url.search, 'X-Robots-Tag': 'noindex, nofollow' },
      });
    }
    if (request.method === 'GET' || request.method === 'HEAD') {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) return asset;
    }
    return openNext.fetch(request, env, ctx);
  },
};

export default worker;
