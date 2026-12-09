import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { PageHero } from '@/components/PageHero';
import { Prose } from '@/components/Prose';
import { getDishes, getLocations, getPage } from '@/lib/content/source';
import type { Dish } from '@/lib/content/types';
import { pageMetadata } from '@/lib/meta';
import { breadcrumbs, menu } from '@/lib/schema';
import { noOrphan, price } from '@/lib/site';

export const revalidate = 3600;

export async function generateMetadata() {
  const page = await getPage('menu');
  return page ? pageMetadata({ title: page.title, description: page.seoDescription, path: '/menu', image: page.image }) : {};
}

export default async function MenuPage() {
  const [page, dishes, locations] = await Promise.all([getPage('menu'), getDishes(), getLocations()]);
  if (!page) notFound();
  const cityOf = new Map(locations.map((l) => [l.slug, l.city]));

  const sections = new Map<string, { name: string; order: number; items: Dish[] }>();
  for (const d of dishes) {
    const s = sections.get(d.section.slug) ?? { name: d.section.name, order: d.section.order, items: [] };
    s.items.push(d);
    sections.set(d.section.slug, s);
  }
  const ordered = [...sections.entries()].sort((a, b) => a[1].order - b[1].order);

  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} lede={page.lede} image={page.image} />
      <nav className="menu-nav" aria-label="Menu sections">
        <div className="wrap">
          <ul>
            {ordered.map(([slug, s]) => (
              <li key={slug}>
                <a href={`#${slug}`}>{s.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="wrap">
        <div style={{ paddingTop: '2.5rem' }}>
          <Prose html={page.html} />
        </div>
        {ordered.map(([slug, s]) => (
          <section key={slug} id={slug} className="menu-section" aria-labelledby={`${slug}-title`}>
            <h2 id={`${slug}-title`}>{s.name}</h2>
            <ul className="menu-list">
              {s.items.map((d) => (
                <li key={d.slug} id={d.slug} className="menu-item">
                  <h3>{noOrphan(d.title)}</h3>
                  <span className="price">
                    <span className="sr-only">Price </span>
                    {price(d.price)}
                  </span>
                  <p>{d.description}</p>
                  {d.locations.length ? (
                    <span className="only">Only in {d.locations.map((l) => cityOf.get(l) ?? l).join(' and ')}</span>
                  ) : null}
                  {d.dietary.length ? (
                    <ul className="tags" aria-label="Dietary">
                      {d.dietary.map((t) => (
                        <li key={t} className="tag">
                          {t}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <JsonLd data={menu(dishes)} />
      <JsonLd data={breadcrumbs([{ name: 'Menu', path: '/menu' }])} />
    </>
  );
}
