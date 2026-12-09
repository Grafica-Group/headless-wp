import { revalidateTag } from 'next/cache';
import { isKnownTag } from '@/lib/content/tags';
import { verifyBodySignature, WEBHOOK_MAX_AGE_SECONDS } from '@/lib/signature';

/**
 * On-demand ISR. WordPress posts here when an editor publishes, updates or unpublishes
 * (wordpress/mu-plugins/tallowmere-headless.php, tallowmere_send_revalidate).
 *  401  signature missing or wrong      400  body unreadable, stale, or no known tag
 *  503  this deployment has no secret   200  { revalidated: [...tags] }
 */
export async function POST(request: Request) {
  const secret = process.env.TALLOWMERE_REVALIDATE_SECRET ?? '';
  if (!secret) return Response.json({ error: 'revalidation is not configured' }, { status: 503 });

  const body = await request.text();
  if (body.length > 10_000) return Response.json({ error: 'body too large' }, { status: 413 });
  if (!(await verifyBodySignature(secret, body, request.headers.get('x-tallowmere-signature')))) {
    return Response.json({ error: 'bad signature' }, { status: 401 });
  }

  let payload: { tags?: unknown; sent?: unknown };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return Response.json({ error: 'body is not JSON' }, { status: 400 });
  }
  const sent = typeof payload.sent === 'number' ? payload.sent : 0;
  if (Math.abs(Date.now() / 1000 - sent) > WEBHOOK_MAX_AGE_SECONDS) {
    return Response.json({ error: 'stale or undated request' }, { status: 400 });
  }
  const tags = Array.isArray(payload.tags) ? payload.tags.filter(isKnownTag) : [];
  if (!tags.length) return Response.json({ error: 'no known tag' }, { status: 400 });

  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags, at: new Date().toISOString() });
}
