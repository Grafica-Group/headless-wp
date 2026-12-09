import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

/**
 * The public preview is built from the CMS export (content/snapshot.json) and has no WordPress behind it, so its
 * pages are served as prerendered and never revalidated: the static-assets cache is that case exactly, and needs
 * no R2 bucket (which may require a payment method) and no KV namespace. A production deploy with a reachable
 * WordPress swaps this for the KV or R2 cache plus a tag cache; README.md, "Trade-offs".
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
