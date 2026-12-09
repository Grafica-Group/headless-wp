import type { DayCode, Dish, Location, OpeningHours, Page, Picture } from './types';

/**
 * WordPress REST JSON in, the front end's model out. Every field is read defensively: a CMS edit must never
 * crash a build, and a field the editor left empty becomes an empty string, not `undefined`.
 * A record that lacks the fields that identify it (id, slug, title) is rejected loudly instead.
 */

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : 0;
};
const rendered = (v: unknown): string => (isObj(v) ? str(v.rendered) : str(v));

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', eacute: 'é', egrave: 'è',
};

/** WordPress returns titles with HTML entities (&#8217;). Decode them for text nodes and meta tags. */
export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n = code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/** Plain text from a fragment of rendered HTML (excerpts, search, meta descriptions). */
export function textFromHtml(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function meta(raw: Json): Json {
  return isObj(raw.meta) ? raw.meta : {};
}

function identity(raw: unknown, kind: string): { raw: Json; id: number; slug: string; title: string } {
  if (!isObj(raw)) throw new Error(`${kind}: not an object`);
  const id = num(raw.id);
  const slug = str(raw.slug);
  const title = decodeEntities(rendered(raw.title));
  if (!id || !slug || !title) throw new Error(`${kind}: missing id, slug or title (${JSON.stringify(raw).slice(0, 120)})`);
  return { raw, id, slug, title };
}

export function picture(v: unknown): Picture | null {
  if (!isObj(v)) return null;
  const file = str(v.file);
  const width = num(v.width);
  const height = num(v.height);
  if (!file || !width || !height) return null;
  return { name: file.replace(/\.[a-z0-9]+$/i, ''), width, height, alt: str(v.alt) };
}

const DAYS: readonly DayCode[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseHours(json: string): OpeningHours[] {
  let data: unknown;
  try {
    data = JSON.parse(json || '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.flatMap((row): OpeningHours[] => {
    if (!isObj(row) || !Array.isArray(row.days)) return [];
    const days = row.days.filter((d): d is DayCode => typeof d === 'string' && (DAYS as readonly string[]).includes(d));
    const opens = str(row.opens);
    const closes = str(row.closes);
    if (!days.length || !TIME.test(opens) || !TIME.test(closes)) return [];
    return [{ days, opens, closes }];
  });
}

const list = (v: unknown): string[] =>
  str(v)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export function toPage(input: unknown): Page {
  const { raw, id, slug, title } = identity(input, 'page');
  const m = meta(raw);
  return {
    id,
    slug,
    title,
    eyebrow: str(m.tm_eyebrow),
    lede: str(m.tm_lede),
    html: rendered(raw.content),
    seoDescription: str(m.tm_seo_description),
    image: picture(raw.tm_image),
    modified: str(raw.modified_gmt ?? raw.modified),
  };
}

export function toLocation(input: unknown): Location {
  const { raw, id, slug, title } = identity(input, 'location');
  const m = meta(raw);
  return {
    id,
    slug,
    title,
    neighborhood: str(m.tm_neighborhood),
    street: str(m.tm_street),
    city: str(m.tm_city),
    region: str(m.tm_region),
    postalCode: str(m.tm_postal_code),
    phone: str(m.tm_phone),
    email: str(m.tm_email),
    hours: parseHours(str(m.tm_hours_json)),
    cuisine: str(m.tm_cuisine),
    priceRange: str(m.tm_price_range),
    lat: num(m.tm_lat),
    lng: num(m.tm_lng),
    seatsPrivate: num(m.tm_seats_private),
    html: rendered(raw.content),
    excerpt: textFromHtml(rendered(raw.excerpt)),
    seoDescription: str(m.tm_seo_description),
    image: picture(raw.tm_image),
    modified: str(raw.modified_gmt ?? raw.modified),
  };
}

export function toDish(input: unknown): Dish {
  const { raw, id, slug, title } = identity(input, 'dish');
  const m = meta(raw);
  const s = isObj(raw.tm_section) ? raw.tm_section : {};
  return {
    id,
    slug,
    title,
    section: { slug: str(s.slug) || 'other', name: decodeEntities(str(s.name)) || 'Other', order: num(s.order) || 99 },
    price: num(m.tm_price),
    dietary: list(m.tm_dietary),
    featured: m.tm_featured === true,
    locations: list(m.tm_locations),
    description: textFromHtml(rendered(raw.excerpt)) || textFromHtml(rendered(raw.content)),
    image: picture(raw.tm_image),
    modified: str(raw.modified_gmt ?? raw.modified),
  };
}

/** Order by WordPress's menu_order, which editors set by drag and drop, then by title. */
export function byMenuOrder<T extends { title: string }>(raw: unknown[], items: T[]): T[] {
  const order = new Map<string, number>();
  raw.forEach((r, i) => {
    if (isObj(r)) order.set(str(r.slug), num(r.menu_order) * 1000 + i);
  });
  return items
    .map((item, i) => ({ item, key: order.get((item as unknown as { slug: string }).slug) ?? i }))
    .sort((a, b) => a.key - b.key || a.item.title.localeCompare(b.item.title))
    .map(({ item }) => item);
}
