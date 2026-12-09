import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { PageHero } from '@/components/PageHero';
import { Prose } from '@/components/Prose';
import { getLocations, getPage } from '@/lib/content/source';
import { pageMetadata } from '@/lib/meta';
import { breadcrumbs } from '@/lib/schema';
import { SITE, telHref } from '@/lib/site';
import { ContactForm } from './ContactForm';

export const revalidate = 3600;

export async function generateMetadata() {
  const page = await getPage('contact');
  return page ? pageMetadata({ title: page.title, description: page.seoDescription, path: '/contact', image: page.image }) : {};
}

export default async function Contact() {
  const [page, locations] = await Promise.all([getPage('contact'), getLocations()]);
  if (!page) notFound();
  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} lede={page.lede} image={page.image} />
      <section className="section">
        <div className="wrap split">
          <div>
            <Prose html={page.html} />
            <ContactForm locations={locations.map((l) => ({ slug: l.slug, city: l.city }))} />
          </div>
          <aside aria-labelledby="call-title">
            <h2 id="call-title" style={{ fontSize: '1.75rem' }}>
              Call a room
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem', display: 'grid', gap: '0.75rem' }}>
              {locations.map((l) => (
                <li key={l.slug}>
                  <strong>{l.city}</strong>
                  <br />
                  <a href={telHref(l.phone)}>{l.phone}</a>
                </li>
              ))}
            </ul>
            <h2 style={{ fontSize: '1.75rem' }}>Write</h2>
            <p>
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
          </aside>
        </div>
      </section>
      <JsonLd data={breadcrumbs([{ name: 'Contact', path: '/contact' }])} />
    </>
  );
}
