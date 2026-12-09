/**
 * Cache tags. WordPress sends these in its webhook (wordpress/mu-plugins/tallowmere-headless.php,
 * tallowmere_tags_for); the two lists must agree, and tests/unit/tags.test.ts reads the PHP to check they do.
 */
export const TAGS = {
  all: 'wp',
  pages: 'pages',
  page: (slug: string) => `page:${slug}`,
  locations: 'locations',
  location: (slug: string) => `location:${slug}`,
  menu: 'menu',
  home: 'home',
  search: 'search',
} as const;

const PATTERN = /^(wp|pages|locations|menu|home|search|page:[a-z0-9-]{1,80}|location:[a-z0-9-]{1,80})$/;

/** Only tags this site issues are accepted from the webhook; anything else is dropped, not forwarded. */
export function isKnownTag(tag: unknown): tag is string {
  return typeof tag === 'string' && PATTERN.test(tag);
}
