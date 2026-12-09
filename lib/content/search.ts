import { textFromHtml } from './normalize';
import type { Dish, Location, Page, SearchHit } from './types';

/**
 * Site search over the normalized content. Chosen over WordPress's /wp/v2/search because core search is a
 * LIKE over title and body only: it cannot find a dish by "vegan" (a meta field) or a room by its city, and
 * the public preview has no live WordPress to ask. Scoring: a title hit outweighs a body hit, every term must match.
 */

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');

export function terms(query: string): string[] {
  return norm(query)
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 8);
}

function score(qs: string[], title: string, body: string): number {
  const t = norm(title);
  const b = norm(body);
  let total = 0;
  for (const q of qs) {
    const inTitle = t.includes(q);
    const inBody = b.includes(q);
    if (!inTitle && !inBody) return 0;
    total += (inTitle ? 10 : 0) + (inBody ? 2 : 0) + (new RegExp(`\\b${q}`).test(t) ? 3 : 0);
  }
  return total;
}

const PAGE_HREF: Record<string, string> = { home: '/' };

export function search(query: string, content: { pages: Page[]; locations: Location[]; dishes: Dish[] }): SearchHit[] {
  const qs = terms(query);
  if (!qs.length) return [];
  const hits: SearchHit[] = [];

  for (const p of content.pages) {
    const body = [p.eyebrow, p.lede, textFromHtml(p.html)].join(' ');
    const s = score(qs, p.title, body);
    if (s) hits.push({ kind: 'page', title: p.title, href: PAGE_HREF[p.slug] ?? `/${p.slug}`, summary: p.lede, score: s });
  }
  for (const l of content.locations) {
    const body = [l.neighborhood, l.street, l.city, l.region, l.excerpt, l.cuisine].join(' ');
    const s = score(qs, l.title, body);
    if (s) hits.push({ kind: 'location', title: l.title, href: `/locations/${l.slug}`, summary: `${l.street}, ${l.city}, ${l.region}`, score: s + 1 });
  }
  for (const d of content.dishes) {
    const body = [d.description, d.section.name, d.dietary.join(' ')].join(' ');
    const s = score(qs, d.title, body);
    if (s) hits.push({ kind: 'dish', title: d.title, href: `/menu#${d.slug}`, summary: d.description, score: s });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 30);
}
