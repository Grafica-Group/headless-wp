import Link from 'next/link';
import type { Route } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { PageHero } from '@/components/PageHero';
import { Pic } from '@/components/Pic';
import { Prose } from '@/components/Prose';
import { getLocations, getPage } from '@/lib/content/source';
import { pageMetadata } from '@/lib/meta';
import { breadcrumbs } from '@/lib/schema';
import { hoursLines, noOrphan, telHref } from '@/lib/site';

export const revalidate = 3600;

export async function generateMetadata() {
  const page = await getPage('locations');
  return page ? pageMetadata({ title: page.title, description: page.seoDescription, path: '/locations' }) : {};
}

export default async function Locations() {
  const [page, locations] = await Promise.all([getPage('locations'), getLocations()]);
  if (!page) notFound();
  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} lede={page.lede} image={null} />
      <section className="section">
        <div className="wrap">
          <ul className="cards">
            {locations.map((l) => (
              <li key={l.slug}>
                <article className="card">
                  <div className="card__media">
                    {l.image ? <Pic pic={l.image} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" /> : null}
                  </div>
                  <div className="card__body">
                    <p className="eyebrow" style={{ marginBottom: 0 }}>
                      {l.neighborhood}
                    </p>
                    <h2 className="card__title">
                      <Link href={`/locations/${l.slug}` as Route} className="card__link">
                        {noOrphan(l.title)}
                      </Link>
                    </h2>
                    <p style={{ margin: 0, fontSize: '1rem' }}>
                      {l.street}, {l.city}, {l.region}
                    </p>
                    <ul className="muted" style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '1rem' }}>
                      {hoursLines(l.hours).map((h) => (
                        <li key={h.days}>
                          {h.days}: {h.time}
                        </li>
                      ))}
                    </ul>
                    {/* A second link inside a card that is itself a link: raised above the card's overlay. */}
                    <a href={telHref(l.phone)} style={{ position: 'relative', zIndex: 1, marginTop: 'auto', fontWeight: 600 }}>
                      Call {l.phone}
                    </a>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: '2.5rem' }}>
            <Prose html={page.html} />
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbs([{ name: 'Locations', path: '/locations' }])} />
    </>
  );
}
