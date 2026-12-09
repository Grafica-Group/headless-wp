import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Page } from '@/lib/content/types';
import { breadcrumbs } from '@/lib/schema';
import { JsonLd } from './JsonLd';
import { PageHero } from './PageHero';
import { Prose } from './Prose';

/** About, private events and any further editorial page: the CMS's hero fields, then the block editor body. */
export function ContentPage({ page, path, aside, actions }: { page: Page; path: string; aside?: ReactNode; actions?: ReactNode }) {
  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} lede={page.lede} image={page.image} actions={actions} />
      <section className="section">
        <div className="wrap split">
          <Prose html={page.html} />
          {aside ?? null}
        </div>
      </section>
      <JsonLd data={breadcrumbs([{ name: page.title, path }])} />
    </>
  );
}

export const ContactLink = () => (
  <Link href="/contact" className="btn">
    Ask about a date
  </Link>
);
