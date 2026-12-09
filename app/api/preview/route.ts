import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyPreviewToken } from '@/lib/signature';

const TYPES = new Set(['page', 'location', 'menu_item']);

/**
 * WordPress's Preview button lands here (preview_post_link filter). The token is an HMAC of the post id, so a
 * link opens the preview of that post only. Draft mode is a cookie scoped to this browser; nothing is cached.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  const type = url.searchParams.get('type') ?? '';
  const secret = process.env.TALLOWMERE_PREVIEW_SECRET ?? '';
  if (!secret || !process.env.WP_URL) return new Response('Previews need a live WordPress connection.', { status: 503 });
  if (!TYPES.has(type) || !(await verifyPreviewToken(secret, id, url.searchParams.get('token')))) {
    return new Response('Invalid preview link.', { status: 401 });
  }
  (await draftMode()).enable();
  // The token rides along: the preview page checks it again, so the draft cookie alone opens no other post.
  redirect(`/preview/${type}/${id}?token=${url.searchParams.get('token')}`);
}
