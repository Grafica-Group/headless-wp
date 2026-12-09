import credits from '@/wordpress/seed/media/credits.json';
import { PageHero } from '@/components/PageHero';
import { pageMetadata } from '@/lib/meta';

export const metadata = pageMetadata({ title: 'Photo credits', description: 'The photographs on this site and their licences.', path: '/credits' });

type Credit = { slug: string; title: string; artist: string; name: string; license: string; page: string };

export default function Credits() {
  return (
    <>
      <PageHero eyebrow="Credits" title="Photo credits" lede="Every photograph on this site is in the public domain (CC0), from Wikimedia Commons. Thank you to the photographers." />
      <section className="section" style={{ paddingTop: '3rem' }}>
        <div className="wrap">
          <ul className="results">
            {(credits as Credit[]).map((c) => (
              <li key={c.slug}>
                <span className="kind">{c.license}</span>
                <a href={c.page} target="_blank" rel="noopener">
                  {c.title.replace(/^File:/, '').replace(/\.jpe?g$/i, '')}
                  <span className="sr-only"> (opens a new tab)</span>
                </a>
                <p>Photographer: {c.name}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
