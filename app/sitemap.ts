import type { MetadataRoute } from 'next';
import { getLocations, getPages } from '@/lib/content/source';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

/** lastmod comes from the content's own modified date, never typed (gestion SV7). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, locations] = await Promise.all([getPages(), getLocations()]);
  const iso = (d?: string) => (d ? new Date(d.endsWith('Z') ? d : `${d}Z`).toISOString() : undefined);
  const pageEntries = pages.map((p) => ({
    url: `${SITE.url}${p.slug === 'home' ? '/' : `/${p.slug}`}`,
    lastModified: iso(p.modified),
  }));
  const locationEntries = locations.map((l) => ({ url: `${SITE.url}/locations/${l.slug}`, lastModified: iso(l.modified) }));
  return [...pageEntries, ...locationEntries];
}
