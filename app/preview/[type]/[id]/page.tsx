import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { PageHero } from '@/components/PageHero';
import { Prose } from '@/components/Prose';
import { toDish, toLocation, toPage } from '@/lib/content/normalize';
import { verifyPreviewToken } from '@/lib/signature';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Preview', robots: { index: false, follow: false } };

type Props = { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ token?: string | string[] }> };

/** Renders the newest unsaved version of a post, read server to server with the preview secret. */
export default async function Preview({ params, searchParams }: Props) {
  const { type, id } = await params;
  const token = (await searchParams).token;
  if (!(await draftMode()).isEnabled) notFound();
  const wp = (process.env.WP_URL ?? '').replace(/\/$/, '');
  const secret = process.env.TALLOWMERE_PREVIEW_SECRET ?? '';
  if (!wp || !secret || !/^\d+$/.test(id)) notFound();
  // Draft mode is a cookie for the whole site; the post's own token is what limits it to this one post.
  if (!(await verifyPreviewToken(secret, Number(id), typeof token === 'string' ? token : null))) notFound();

  const res = await fetch(`${wp}/wp-json/tallowmere/v1/preview/${id}`, {
    headers: { 'x-tallowmere-preview': secret },
    cache: 'no-store',
  });
  if (!res.ok) notFound();
  const raw: unknown = await res.json();
  if ((raw as { type?: string }).type !== type) notFound();

  const bar = (
    <div className="preview-bar" role="status">
      <span>Preview of a {type.replace('_', ' ')}: unpublished changes, visible only to you.</span>
      <a href="/api/exit-preview">Leave preview</a>
    </div>
  );

  if (type === 'page') {
    const p = toPage(raw);
    return (
      <>
        {bar}
        <PageHero eyebrow={p.eyebrow} title={p.title} lede={p.lede} image={p.image} />
        <section className="section">
          <div className="wrap">
            <Prose html={p.html} />
          </div>
        </section>
      </>
    );
  }
  const item = type === 'location' ? toLocation(raw) : toDish(raw);
  return (
    <>
      {bar}
      <PageHero eyebrow={type === 'location' ? 'Location' : 'Menu item'} title={item.title} lede={'excerpt' in item ? item.excerpt : item.description} image={item.image} />
    </>
  );
}
