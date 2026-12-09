import type { DayCode, OpeningHours } from './content/types';

export const SITE = {
  name: 'Tallowmere Kitchens',
  shortName: 'Tallowmere',
  url: (process.env.SITE_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, ''),
  email: 'hello@tallowmere.example',
  /** Every build is noindex unless a launch is approved (gestion standard LA1). */
  indexable: process.env.SITE_INDEXABLE === 'true',
  nav: [
    { href: '/menu', label: 'Menu' },
    { href: '/locations', label: 'Locations' },
    { href: '/private-events', label: 'Private events' },
    { href: '/about', label: 'Our story' },
    { href: '/contact', label: 'Contact' },
  ],
} as const;

const DAY_NAMES: Record<DayCode, string> = {
  Mo: 'Monday', Tu: 'Tuesday', We: 'Wednesday', Th: 'Thursday', Fr: 'Friday', Sa: 'Saturday', Su: 'Sunday',
};
const ORDER: DayCode[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export const schemaDay = (d: DayCode) => `https://schema.org/${DAY_NAMES[d]}`;

/** "Monday to Thursday" for a run of consecutive days, "Friday and Saturday" for two. No dashes (DS35). */
export function dayRange(days: DayCode[]): string {
  const sorted = [...days].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) return '';
  if (sorted.length === 1) return DAY_NAMES[first];
  const consecutive = sorted.every((d, i) => i === 0 || ORDER.indexOf(d) === ORDER.indexOf(sorted[i - 1]!) + 1);
  if (sorted.length === 2) return `${DAY_NAMES[first]} and ${DAY_NAMES[last]}`;
  if (consecutive) return `${DAY_NAMES[first]} to ${DAY_NAMES[last]}`;
  return sorted.map((d) => DAY_NAMES[d]).join(', ');
}

/** "4 pm", "11:30 am", "12 pm". */
export function clock(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
}

export function hoursLines(hours: OpeningHours[]): { days: string; time: string }[] {
  return hours.map((h) => ({ days: dayRange(h.days), time: `${clock(h.opens)} to ${clock(h.closes)}` }));
}

export function telHref(phone: string): string {
  return `tel:+1${phone.replace(/\D/g, '')}`;
}

export function price(n: number): string {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

/**
 * DS20: no paragraph or heading ends on a single word. CSS text-wrap does most of it; this joins the last two
 * words with a non-breaking space for the browsers and widths where it still does not.
 */
export function noOrphan(text: string): string {
  // Only with three words or more: joining the two words of a two word title makes it unbreakable, and a long
  // one then runs out of its column (measured on "Tallowmere Louisville" at 1440 px, 08/12/2026).
  if (text.trim().split(/\s+/).length < 3) return text;
  return text.replace(/\s+(\S+)\s*$/, ' $1');
}
