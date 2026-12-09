import type { ReactNode } from 'react';
import type { Picture } from '@/lib/content/types';
import { noOrphan } from '@/lib/site';
import { Pic } from './Pic';

/** One hero structure on every page (checklist, Heroes): text on a dark ground, the picture beside it. */
export function PageHero({
  eyebrow,
  title,
  lede,
  image,
  actions,
  home = false,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  image?: Picture | null;
  actions?: ReactNode;
  home?: boolean;
}) {
  const cls = ['hero', home ? '' : 'hero--page', image ? '' : 'hero--plain', 'on-dark'].filter(Boolean).join(' ');
  return (
    <section className={cls} id="hero" aria-labelledby="page-title">
      <div className="hero__text">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 id="page-title">{noOrphan(title)}</h1>
        {lede ? <p className="lede">{noOrphan(lede)}</p> : null}
        {actions ? <div className="actions">{actions}</div> : null}
      </div>
      {image ? (
        <div className="hero__media">
          <Pic pic={image} sizes="100vw" /* object-fit: cover shows it wider than its column */ priority />
        </div>
      ) : null}
    </section>
  );
}
