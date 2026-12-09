import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { previewToken, safeEqual, verifyBodySignature, verifyPreviewToken } from '@/lib/signature';

const secret = 'test-secret-not-a-real-one';
const php = (msg: string) => createHmac('sha256', secret).update(msg).digest('hex'); // what PHP's hash_hmac makes

describe('webhook signature', () => {
  const body = JSON.stringify({ tags: ['wp'], sent: 1 });
  it('accepts the signature WordPress computes', async () => {
    expect(await verifyBodySignature(secret, body, `sha256=${php(body)}`)).toBe(true);
  });
  it('refuses a changed body, a wrong secret, a missing prefix, no header, no secret', async () => {
    expect(await verifyBodySignature(secret, body + ' ', `sha256=${php(body)}`)).toBe(false);
    expect(await verifyBodySignature('other', body, `sha256=${php(body)}`)).toBe(false);
    expect(await verifyBodySignature(secret, body, php(body))).toBe(false);
    expect(await verifyBodySignature(secret, body, null)).toBe(false);
    expect(await verifyBodySignature('', body, `sha256=${php(body)}`)).toBe(false);
  });
});

describe('preview token', () => {
  it('matches PHP and binds to one post id', async () => {
    expect(await previewToken(secret, 42)).toBe(php('preview:42'));
    expect(await verifyPreviewToken(secret, 42, php('preview:42'))).toBe(true);
    expect(await verifyPreviewToken(secret, 43, php('preview:42'))).toBe(false);
    expect(await verifyPreviewToken(secret, -1, php('preview:-1'))).toBe(false);
  });
});

describe('safeEqual', () => {
  it('compares whole strings, length included', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
    expect(safeEqual('', '')).toBe(true);
  });
});
