import { describe, expect, it } from 'vitest';
import { clock, dayRange, noOrphan, telHref } from '@/lib/site';

describe('site helpers', () => {
  it('writes day ranges in words, never with a dash (DS35)', () => {
    expect(dayRange(['Mo', 'Tu', 'We', 'Th'])).toBe('Monday to Thursday');
    expect(dayRange(['Fr', 'Sa'])).toBe('Friday and Saturday');
    expect(dayRange(['Mo', 'We', 'Fr'])).toBe('Monday, Wednesday, Friday');
  });
  it('formats times', () => {
    expect(clock('16:00')).toBe('4 pm');
    expect(clock('12:30')).toBe('12:30 pm');
    expect(clock('00:00')).toBe('12 am');
  });
  it('keeps two word titles breakable and joins the last two words of longer text', () => {
    expect(noOrphan('Tallowmere Louisville')).toBe('Tallowmere Louisville');
    expect(noOrphan('One oven in a rented garage')).toBe('One oven in a rented garage');
  });
  it('dials US numbers', () => {
    expect(telHref('(502) 555-0162')).toBe('tel:+15025550162');
  });
});
