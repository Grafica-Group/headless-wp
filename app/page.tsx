import Link from 'next/link';
import type { Route } from 'next';
import { notFound } from 'next/navigation';
import { PageHero } from '@/components/PageHero';
import { Pic } from '@/components/Pic';
import { Prose } from '@/components/Prose';
import { getDishes, getLocations, getPage } from '@/lib/content/source';
import { pageMetadata } from '@/lib/meta';
import { hoursLines, noOrphan, price } from '@/lib/site';

export const revalidate = 3600;

export async function generateMetadata() {
  const page = await getPage('home');
  return pageMetadata({ description: page?.seoDescription ?? '', path: '/' });
}

export default async function Home() {
  const [page, dishes, locations] = await Promise.all([getPage('home'), getDishes(), getLocations()]);
  if (!page) notFound();
  const featured = dishes.filter((d) => d.featured && d.image).slice(0, 4);
  const band = locations.find((l) => l.slug === 'madison')?.image ?? null;

  return (
    <>
      <PageHero
        home
        eyebrow={page.eyebrow}
        title={page.title}
        lede={page.lede}
        image={page.image}
        actions={
          <>
            <Link href="/locations" className="btn">
              Find a table
            </Link>
            <Link href="/menu" className="btn btn--ghost">
              See the menu
            </Link>
          </>
        }
      />

      <section className="section" aria-labelledby="story-title">
        <div className="wrap split">
          <div>
            <p className="eyebrow">How we started</p>
            <h2 id="story-title">{noOrphan('One oven in a rented garage')}</h2>
          </div>
          <div>
            <Prose html={page.html} />
            <Link href="/about">Read our story</Link>
          </div>
        </div>
      </section>

      <section className="section on-paper-2" aria-labelledby="dishes-title">
        <div className="wrap">
          <div className="section__head">
            <div>
              <p className="eyebrow">From the fire</p>
              <h2 id="dishes-title">{noOrphan('What the regulars order')}</h2>
            </div>
            <Link href="/menu" className="btn btn--ghost">
              Full menu
            </Link>
          </div>
          <ul className="cards">
            {featured.map((d) => (
              <li key={d.slug}>
                <article className="card">
                  <div className="card__media">
                    {d.image ? <Pic pic={d.image} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" /> : null}
                  </div>
                  <div className="card__body">
                    <h3 className="card__title">
                      <Link href={`/menu#${d.slug}` as Route} className="card__link">
                        {noOrphan(d.title)}
                      </Link>
                    </h3>
                    <p className="muted" style={{ margin: 0, fontSize: '1rem' }}>
                      {d.description}
                    </p>
                    <div className="card__meta" style={{ marginTop: 'auto' }}>
                      <span>{d.section.name}</span>
                      <span className="price">{price(d.price)}</span>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band" aria-labelledby="band-title">
        {band ? (
          <div className="band__media">
            <Pic pic={band} sizes="100vw" />
          </div>
        ) : null}
        <div className="wrap">
          <div className="band__panel">
            <h2 id="band-title" className="sr-only">
              Private dining
            </h2>
            <p className="big">{noOrphan('Every room has its own door and its own table, for twelve guests or sixty.')}</p>
            <Link href="/private-events" className="btn">
              Plan a private dinner
            </Link>
          </div>
        </div>
      </section>

      <section className="section on-dark" aria-labelledby="rooms-title">
        <div className="wrap">
          <div className="section__head">
            <div>
              <p className="eyebrow">Four rooms</p>
              <h2 id="rooms-title">{noOrphan('A short walk from the river, in every town')}</h2>
            </div>
            <Link href="/locations" className="btn">
              All locations
            </Link>
          </div>
          <ul className="directory">
            {locations.map((l) => {
              const first = hoursLines(l.hours)[0];
              return (
                <li key={l.slug}>
                  <Link href={`/locations/${l.slug}` as Route}>
                    <h3>{l.city}</h3>
                    <span className="arrow" aria-hidden="true">
                      →
                    </span>
                    <p>
                      {l.street}, {l.neighborhood}
                      {first ? ` · ${first.days}, ${first.time}` : ''}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
