import { notFound } from 'next/navigation';
import { ContentPage } from '@/components/ContentPage';
import { getPage } from '@/lib/content/source';
import { pageMetadata } from '@/lib/meta';

export const revalidate = 3600;
const SLUG = 'about';

export async function generateMetadata() {
  const page = await getPage(SLUG);
  return page ? pageMetadata({ title: page.title, description: page.seoDescription, path: `/${SLUG}`, image: page.image }) : {};
}

export default async function About() {
  const page = await getPage(SLUG);
  if (!page) notFound();
  return <ContentPage page={page} path={`/${SLUG}`} />;
}
