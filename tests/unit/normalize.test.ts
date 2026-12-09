import { describe, expect, it } from 'vitest';
import snapshot from '@/content/snapshot.json';
import { decodeEntities, parseHours, toDish, toLocation, toPage } from '@/lib/content/normalize';

describe('normalize', () => {
  it('reads every record of the committed snapshot', () => {
    expect(snapshot.pages.map(toPage).map((p) => p.slug).sort()).toEqual(
      ['about', 'contact', 'home', 'locations', 'menu', 'private-events'],
    );
    const locations = snapshot.locations.map(toLocation);
    expect(locations).toHaveLength(4);
    for (const l of locations) {
      expect(l.hours.length).toBeGreaterThan(0);
      expect(l.region).toMatch(/^[A-Z]{2}$/);
      expect(l.phone).toMatch(/555-01\d\d$/); // the range reserved for fiction
      expect(l.email.endsWith('.example')).toBe(true);
    }
    const dishes = snapshot.dishes.map(toDish);
    expect(dishes.every((d) => d.price > 0 && d.section.slug !== 'other')).toBe(true);
  });
  it('rejects a record without identity instead of rendering a blank', () => {
    expect(() => toPage({ id: 1, slug: '', title: { rendered: 'x' } })).toThrow(/missing/);
    expect(() => toLocation(null)).toThrow();
  });
  it('turns empty fields into empty strings, not undefined', () => {
    const p = toPage({ id: 9, slug: 'x', title: { rendered: 'X' } });
    expect(p.eyebrow).toBe('');
    expect(p.image).toBeNull();
  });
  it('decodes WordPress entities', () => {
    expect(decodeEntities('Ember &amp; Oak&#8217;s &#x201c;fire&#x201d;')).toBe('Ember & Oak’s “fire”');
  });
  it('drops malformed hours rows', () => {
    expect(parseHours('[{"days":["Mo","Xx"],"opens":"16:00","closes":"22:00"},{"days":["Tu"],"opens":"25:00","closes":"22:00"}]')).toEqual([
      { days: ['Mo'], opens: '16:00', closes: '22:00' },
    ]);
    expect(parseHours('not json')).toEqual([]);
  });
});
