/**
 * HMAC-SHA256 helpers shared by the webhook and the preview route. Web Crypto only, so the same code runs
 * in Node (next start, tests) and in the Cloudflare Workers runtime.
 */

const enc = new TextEncoder();

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time comparison of two hex strings of any length. */
export function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/** The webhook header is "sha256=<hex>" over the raw request body, as WordPress sends it. */
export async function verifyBodySignature(secret: string, body: string, header: string | null): Promise<boolean> {
  if (!secret || !header?.startsWith('sha256=')) return false;
  return safeEqual(await hmacHex(secret, body), header.slice(7).toLowerCase());
}

/** The preview link's token, as wordpress/mu-plugins/tallowmere-headless.php makes it. */
export async function previewToken(secret: string, id: number): Promise<string> {
  return hmacHex(secret, `preview:${id}`);
}

export async function verifyPreviewToken(secret: string, id: number, token: string | null): Promise<boolean> {
  if (!secret || !token || !Number.isInteger(id) || id <= 0) return false;
  return safeEqual(await previewToken(secret, id), token.toLowerCase());
}

/** A webhook older than this is refused, so a captured request cannot be replayed later. */
export const WEBHOOK_MAX_AGE_SECONDS = 300;
