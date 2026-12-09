import type { Metadata, Viewport } from 'next';
import { Fraunces, Source_Sans_3 } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { JsonLd } from '@/components/JsonLd';
import { StickyCta } from '@/components/StickyCta';
import { getLocations } from '@/lib/content/source';
import { organization, website } from '@/lib/schema';
import { SITE } from '@/lib/site';
import './globals.css';

// Open Font License faces, downloaded at build time and served from this site (gestion BU7; docs/fonts.md).
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap', axes: ['opsz'] });
const source = Source_Sans_3({ subsets: ['latin'], variable: '--font-source', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | Wood fire cooking on the Ohio River`, template: `%s | ${SITE.name}` },
  description: 'Four wood fire restaurants along the Ohio River valley.',
  applicationName: SITE.name,
  robots: SITE.indexable ? { index: true, follow: true } : { index: false, follow: false, nocache: true },
  openGraph: { type: 'website', siteName: SITE.name, locale: 'en_US' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#201915', colorScheme: 'light' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locations = await getLocations();
  return (
    <html lang="en-US" className={`${fraunces.variable} ${source.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer locations={locations} />
        <StickyCta />
        <JsonLd data={organization()} />
        <JsonLd data={website()} />
      </body>
    </html>
  );
}
