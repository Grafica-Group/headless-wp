'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

/** DS29: floats with no bar behind it, on phones only (CSS), and appears once the hero has scrolled past. */
export function StickyCta() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const hero = document.getElementById('hero');
    if (!hero) return; // every page has one; without it the calls to action stay hidden
    const io = new IntersectionObserver(([entry]) => setVisible(!entry?.isIntersecting), { threshold: 0 });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <div className="sticky-cta" data-visible={visible} aria-hidden={!visible} data-testid="sticky-cta">
      <Link href="/menu" className="btn btn--ghost" tabIndex={visible ? 0 : -1} style={{ background: 'var(--paper)' }}>
        Menu
      </Link>
      <Link href="/locations" className="btn" tabIndex={visible ? 0 : -1}>
        Find a table
      </Link>
    </div>
  );
}
