import Link from 'next/link';
import type { Route } from 'next';
import { PageHero } from '@/components/PageHero';
import { search } from '@/lib/content/search';
import { getDishes, getLocations, getPages } from '@/lib/content/source';
import { pageMetadata } from '@/lib/meta';

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export const metadata = {
  ...pageMetadata({ title: 'Search', description: 'Search the menu, the locations and every page of Tallowmere Kitchens.', path: '/search' }),
  robots: { index: false, follow: true },
};

const KIND = { page: 'Page', location: 'Location', dish: 'On the menu' } as const;

export default async function SearchPage({ searchParams }: Props) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, 100).trim() ?? '';
  const [pages, locations, dishes] = await Promise.all([getPages(), getLocations(), getDishes()]);
  const hits = q ? search(q, { pages, locations, dishes }) : [];

  return (
    <>
      <PageHero eyebrow="Search" title="Find a dish, a room or a page" lede="Try a dish, a city or a need, like trout, Louisville or vegan." />
      <section className="section" style={{ paddingTop: '3rem' }}>
        <div className="wrap">
          <form action="/search" method="get" role="search" className="searchbar">
            <div className="field">
              <label htmlFor="q">Search the site</label>
              <input id="q" name="q" type="search" defaultValue={q} autoComplete="off" />
            </div>
            <button type="submit" className="btn">
              Search
            </button>
          </form>
          <div role="status" aria-live="polite">
            {q ? (
              <p style={{ marginTop: '2rem' }} data-testid="result-count">
                {hits.length === 0
                  ? `Nothing matches "${q}". Try one word, or browse the menu.`
                  : `${hits.length} ${hits.length === 1 ? 'result' : 'results'} for "${q}"`}
              </p>
            ) : null}
          </div>
          {hits.length ? (
            <ul className="results">
              {hits.map((h) => (
                <li key={h.href}>
                  <span className="kind">{KIND[h.kind]}</span>
                  <Link href={h.href as Route}>{h.title}</Link>
                  {h.summary ? <p>{h.summary}</p> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </>
  );
}
