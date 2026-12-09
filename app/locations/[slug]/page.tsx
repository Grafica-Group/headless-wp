import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { MapCard } from '@/components/MapCard';
import { PageHero } from '@/components/PageHero';
import { getDishes, getLocation, getLocations } from '@/lib/content/source';
import { pageMetadata } from '@/lib/meta';
import { breadcrumbs, restaurant } from '@/lib/schema';
import { SITE, hoursLines, telHref } from '@/lib/site';

export const revalidate = 3600;
// A location published after the build is rendered on first request, then cached like the rest (ISR).
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getLocations()).map((l) => ({ slug: l.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const l = await getLocation((await params).slug);
  return l ? pageMetadata({ title: l.title, description: l.seoDescription, path: `/locations/${l.slug}`, image: l.image }) : {};
}

export default async function LocationPage({ params }: Props) {
  const { slug } = await params;
  const [l, dishes] = await Promise.all([getLocation(slug), getDishes()]);
  if (!l) notFound();
  const onlyHere = dishes.filter((d) => d.locations.includes(l.slug));

  return (
    <>
      <PageHero
        eyebrow={`${l.neighborhood}, ${l.city}`}
        title={l.title}
        lede={l.excerpt}
        image={l.image}
        actions={
          <>
            <a href={telHref(l.phone)} className="btn">
              Call to book
            </a>
            <Link href="/menu" className="btn btn--ghost">
              See the menu
            </Link>
          </>
        }
      />
      <section className="section">
        <div className="wrap split">
          <div className="facts">
            <div>
              <h2>Hours</h2>
              <table className="hours">
                <caption className="sr-only">Opening hours</caption>
                <tbody>
                  {hoursLines(l.hours).map((h) => (
                    <tr key={h.days}>
                      <th scope="row">{h.days}</th>
                      <td>{h.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h2>Reach the room</h2>
              <p style={{ margin: 0 }}>
                <a href={telHref(l.phone)}>{l.phone}</a>
                <br />
                <a href={`mailto:${l.email}`}>{l.email}</a>
              </p>
            </div>
            <div>
              <h2>Private dining</h2>
              <p style={{ margin: 0 }}>
                Private dining for up to {l.seatsPrivate} guests. <Link href="/private-events">Plan an event</Link>
              </p>
            </div>
            {onlyHere.length ? (
              <div>
                <h2>Only at this fire</h2>
                <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                  {onlyHere.map((d) => (
                    <li key={d.slug}>
                      <Link href={`/menu#${d.slug}`}>{d.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <MapCard location={l} />
        </div>
      </section>
      <JsonLd data={restaurant(l, l.image ? `${SITE.url}/media/${l.image.name}-1280.webp` : undefined)} />
      <JsonLd data={breadcrumbs([{ name: 'Locations', path: '/locations' }, { name: l.title, path: `/locations/${l.slug}` }])} />
    </>
  );
}
