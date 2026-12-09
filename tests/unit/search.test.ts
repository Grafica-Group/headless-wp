import { describe, expect, it } from 'vitest';
import snapshot from '@/content/snapshot.json';
import { toDish, toLocation, toPage } from '@/lib/content/normalize';
import { search } from '@/lib/content/search';

const content = {
  pages: snapshot.pages.map(toPage),
  locations: snapshot.locations.map(toLocation),
  dishes: snapshot.dishes.map(toDish),
};

describe('search', () => {
  it('finds dishes by title and by a dietary tag held in meta', () => {
    expect(search('trout', content).map((h) => h.title)).toEqual(expect.arrayContaining(['Mountain trout on the plank', 'Smoked trout dip']));
    const vegan = search('vegan', content);
    expect(vegan.length).toBeGreaterThanOrEqual(3);
    expect(vegan.every((h) => h.kind === 'dish')).toBe(true);
  });
  it('finds a location by its city and ranks it first', () => {
    expect(search('louisville', content)[0]?.href).toBe('/locations/louisville');
  });
  it('requires every term, ignores accents and case', () => {
    expect(search('TROUT brisket', content)).toEqual([]);
    expect(search('creme fraiche', content)[0]?.title).toBe('Smoked trout dip');
  });
  it('returns nothing for nonsense or an empty query', () => {
    expect(search('zzqx', content)).toEqual([]);
    expect(search('  ', content)).toEqual([]);
  });
});
