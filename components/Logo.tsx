import Link from 'next/link';

/** The mark: an oven door's arch with the fire inside it. The arch is the site's one decorative shape (DS10). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 44" aria-hidden="true" focusable="false">
      <path d="M3 42V18a15 15 0 0 1 30 0v24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M18 38c-4.4 0-7.5-3.1-7.5-7.3 0-4.6 3.8-6.6 4.6-11.2 2.6 2.3 3.3 5 3 7.1 1.5-1 2.7-2.9 3-4.8 2.7 2.5 4.4 5.5 4.4 8.9 0 4.2-3.1 7.3-7.5 7.3z"
        fill="currentColor"
      />
      <path d="M1 42.5h34" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo">
      <LogoMark className="logo__mark" />
      <span className="logo__word">
        <span className="logo__name">Tallowmere</span>{' '}
        <span className="logo__sub">Kitchens</span>
      </span>
      <span className="sr-only">, home</span>
    </Link>
  );
}
