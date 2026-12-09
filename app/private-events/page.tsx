import { notFound } from 'next/navigation';
import { ContactLink, ContentPage } from '@/components/ContentPage';
import { getLocations, getPage } from '@/lib/content/source';
import { pageMetadata } from '@/lib/meta';

export const revalidate = 3600;
const SLUG = 'private-events';

export async function generateMetadata() {
  const page = await getPage(SLUG);
  return page ? pageMetadata({ title: page.title, description: page.seoDescription, path: `/${SLUG}`, image: page.image }) : {};
}

export default async function PrivateEvents() {
  const [page, locations] = await Promise.all([getPage(SLUG), getLocations()]);
  if (!page) notFound();
  const rooms = (
    <aside aria-labelledby="rooms-title">
      <h2 id="rooms-title" style={{ fontSize: '1.75rem' }}>
        Rooms by location
      </h2>
      <table className="hours">
        <caption className="sr-only">Private room capacity at each location</caption>
        <thead>
          <tr>
            <th scope="col">Location</th>
            <th scope="col">Seated guests</th>
          </tr>
        </thead>
        <tbody>
          {locations.map((l) => (
            <tr key={l.slug}>
              <th scope="row">{l.city}</th>
              <td>Up to {l.seatsPrivate}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="actions">
        <ContactLink />
      </div>
    </aside>
  );
  return <ContentPage page={page} path={`/${SLUG}`} aside={rooms} />;
}
