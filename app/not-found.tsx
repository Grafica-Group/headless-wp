import Link from 'next/link';

export const metadata = { title: 'Page not found' }; // Next adds noindex to a 404 itself

export default function NotFound() {
  return (
    <section className="hero hero--plain on-dark" id="hero" aria-labelledby="page-title">
      <div className="hero__text">
        <p className="eyebrow">Error 404</p>
        <h1 id="page-title">This table is not on the floor plan</h1>
        <p className="lede">The page you asked for does not exist, or it moved. The menu and the rooms are still here.</p>
        <div className="actions">
          <Link href="/" className="btn">
            Back to the home page
          </Link>
          <Link href="/search" className="btn btn--ghost">
            Search the site
          </Link>
        </div>
      </div>
    </section>
  );
}
