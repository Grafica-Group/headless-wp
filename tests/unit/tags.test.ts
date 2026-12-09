import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isKnownTag, TAGS } from '@/lib/content/tags';

describe('cache tags', () => {
  it('accepts every tag WordPress can send and nothing else', () => {
    const php = fs.readFileSync(path.join(import.meta.dirname, '../../wordpress/mu-plugins/tallowmere-headless.php'), 'utf8');
    const block = php.slice(php.indexOf('function tallowmere_tags_for'), php.indexOf('function tallowmere_send_revalidate'));
    const sent = [...block.matchAll(/'([a-z]+:?)'/g)].map((m) => (m[1]!.endsWith(':') ? `${m[1]}some-slug` : m[1]!));
    const fixed = sent.filter((t) => !['page', 'location', 'menu_item'].includes(t));
    expect(fixed.length).toBeGreaterThan(5);
    for (const t of fixed) expect(isKnownTag(t), t).toBe(true);
    expect(isKnownTag(TAGS.page('about'))).toBe(true);
    expect(isKnownTag('page:../../etc')).toBe(false);
    expect(isKnownTag('everything')).toBe(false);
    expect(isKnownTag(42)).toBe(false);
  });
});
