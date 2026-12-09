import Link from 'next/link';
import type { Route } from 'next';
import type { Location } from '@/lib/content/types';
import { SITE } from '@/lib/site';
import { Logo } from './Logo';

export function Footer({ locations }: { locations: Location[] }) {
  return (
    <footer className="footer on-dark">
      <div className="wrap">
        <div className="footer__grid">
          <div>
            <Logo />
            <p className="muted" style={{ marginTop: '1.25rem', maxWidth: '22rem' }}>
              Wood fire cooking from the Ohio River valley, since 2011.
            </p>
          </div>
          <div>
            <h2>Visit</h2>
            <ul>
              {locations.map((l) => (
                <li key={l.slug}>
                  <Link href={`/locations/${l.slug}` as Route}>{l.city}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Explore</h2>
            <ul>
              {SITE.nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href as Route}>{n.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/search">Search</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2>Write to us</h2>
            <ul>
              <li>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </li>
              <li>
                <Link href="/contact">Contact form</Link>
              </li>
              <li>
                <Link href="/credits">Photo credits</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__note">
          <p>Tallowmere Kitchens is a fictional client, built as a headless WordPress case study.</p>
          <p>
            <a href="https://grafica.group" target="_blank" rel="noopener">
              Powered by GCG
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
