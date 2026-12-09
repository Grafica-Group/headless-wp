/** The front end's own content model. WordPress's REST shape stops at lib/content/normalize.ts. */

export interface Picture {
  /** Derivative base name in /public/media, e.g. "tallowmere-tavern". */
  name: string;
  width: number;
  height: number;
  alt: string;
}

export interface Page {
  id: number;
  slug: string;
  title: string;
  eyebrow: string;
  lede: string;
  html: string;
  seoDescription: string;
  image: Picture | null;
  modified: string;
}

export type DayCode = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';

export interface OpeningHours {
  days: DayCode[];
  opens: string;
  closes: string;
}

export interface Location {
  id: number;
  slug: string;
  title: string;
  neighborhood: string;
  street: string;
  city: string;
  region: string;
  postalCode: string;
  phone: string;
  email: string;
  hours: OpeningHours[];
  cuisine: string;
  priceRange: string;
  lat: number;
  lng: number;
  seatsPrivate: number;
  html: string;
  excerpt: string;
  seoDescription: string;
  image: Picture | null;
  modified: string;
}

export interface MenuSection {
  slug: string;
  name: string;
  order: number;
}

export interface Dish {
  id: number;
  slug: string;
  title: string;
  section: MenuSection;
  price: number;
  dietary: string[];
  featured: boolean;
  /** Location slugs that serve it; empty means every location. */
  locations: string[];
  description: string;
  image: Picture | null;
  modified: string;
}

/** What WordPress returned, kept raw so both sources go through the same normalizer. */
export interface RawSnapshot {
  generatedAt: string;
  source: string;
  pages: unknown[];
  locations: unknown[];
  dishes: unknown[];
}

export interface SearchHit {
  kind: 'page' | 'location' | 'dish';
  title: string;
  href: string;
  summary: string;
  score: number;
}
