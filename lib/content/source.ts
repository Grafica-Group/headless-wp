import 'server-only';
import snapshotJson from '@/content/snapshot.json';
import { byMenuOrder, toDish, toLocation, toPage } from './normalize';
import { TAGS } from './tags';
import type { Dish, Location, Page, RawSnapshot } from './types';

/**
 * Two sources, one shape.
 *  - Live: WP_URL is set. Every request to WordPress carries cache tags; ISR keeps pages static for an hour,
 *    and the WordPress webhook (/api/revalidate) expires the tags the moment an editor publishes.
 *  - Snapshot: no WP_URL. content/snapshot.json, exported from WordPress by scripts/snapshot.mjs, is read
 *    instead. This is how the public preview is built, because the CMS runs locally in WordPress Playground
 *    and is not reachable from Cloudflare. README.md, "Trade-offs", explains why.
 */

export const REVALIDATE_SECONDS = 3600;

const wpUrl = (process.env.WP_URL ?? '').replace(/\/$/, '');
export const contentSource: 'live' | 'snapshot' = wpUrl ? 'live' : 'snapshot';

const snapshot = snapshotJson as unknown as RawSnapshot;

/** Every page of a WordPress list: it caps per_page at 100 and says how many pages there are in a header. */
async function wp(path: string, tags: string[]): Promise<unknown[]> {
  const out: unknown[] = [];
  for (let page = 1, pages = 1; page <= pages && page <= 50; page++) {
    const url = `${wpUrl}/wp-json/wp/v2/${path}${path.includes('?') ? '&' : '?'}page=${page}`;
    const res = await fetch(url, { next: { tags, revalidate: REVALIDATE_SECONDS } });
    if (!res.ok) throw new Error(`WordPress ${res.status} on ${path} page ${page}`);
    const data: unknown = await res.json();
    if (!Array.isArray(data)) throw new Error(`WordPress returned a non-list on ${path}`);
    out.push(...data);
    pages = Number(res.headers.get('x-wp-totalpages') ?? '1') || 1;
  }
  return out;
}

const LIST = 'per_page=100&orderby=menu_order&order=asc&status=publish';

async function rawPages(): Promise<unknown[]> {
  return contentSource === 'live' ? wp(`pages?${LIST}`, [TAGS.all, TAGS.pages]) : snapshot.pages;
}
async function rawLocations(): Promise<unknown[]> {
  return contentSource === 'live' ? wp(`locations?${LIST}`, [TAGS.all, TAGS.locations]) : snapshot.locations;
}
async function rawDishes(): Promise<unknown[]> {
  return contentSource === 'live' ? wp(`dishes?${LIST}`, [TAGS.all, TAGS.menu]) : snapshot.dishes;
}

export async function getPages(): Promise<Page[]> {
  const raw = await rawPages();
  return byMenuOrder(raw, raw.map(toPage));
}

export async function getPage(slug: string): Promise<Page | null> {
  if (contentSource === 'live') {
    const raw = await wp(`pages?slug=${encodeURIComponent(slug)}&status=publish`, [TAGS.all, TAGS.pages, TAGS.page(slug)]);
    return raw[0] ? toPage(raw[0]) : null;
  }
  return (await getPages()).find((p) => p.slug === slug) ?? null;
}

export async function getLocations(): Promise<Location[]> {
  const raw = await rawLocations();
  return byMenuOrder(raw, raw.map(toLocation));
}

export async function getLocation(slug: string): Promise<Location | null> {
  if (contentSource === 'live') {
    const raw = await wp(`locations?slug=${encodeURIComponent(slug)}&status=publish`, [
      TAGS.all,
      TAGS.locations,
      TAGS.location(slug),
    ]);
    return raw[0] ? toLocation(raw[0]) : null;
  }
  return (await getLocations()).find((l) => l.slug === slug) ?? null;
}

export async function getDishes(): Promise<Dish[]> {
  const raw = await rawDishes();
  return byMenuOrder(raw, raw.map(toDish));
}

export const snapshotGeneratedAt = snapshot.generatedAt;
