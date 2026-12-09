'use client';
import Link from 'next/link';
import type { Route } from 'next';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CloseIcon, MenuIcon } from './Icons';
import { LogoMark } from './Logo';
import { isCurrent } from './NavLinks';

/** DS30: a hamburger that opens a full height menu. BU4: it scrolls to its last link and holds the page still. */
export function MobileNav({ items }: { items: readonly { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const openBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.classList.toggle('menu-open', open);
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        openBtn.current?.focus();
      }
      if (e.key === 'Tab' && drawer.current) {
        // Keep focus inside the open menu.
        const f = drawer.current.querySelectorAll<HTMLElement>('a[href], button');
        const first = f[0];
        const last = f[f.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
    };
  }, [open]);

  return (
    <>
      <button
        ref={openBtn}
        type="button"
        className="burger"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
      >
        <MenuIcon />
        <span className="sr-only">Open menu</span>
      </button>
      <div
        ref={drawer}
        id="mobile-menu"
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!open}
      >
        <div className="drawer__top">
          <Link href="/" className="logo" style={{ color: 'var(--on-char)' }} onClick={() => setOpen(false)}>
            <LogoMark className="logo__mark" />
            <span className="logo__word">
              <span className="logo__name">Tallowmere</span>
              <span className="logo__sub" style={{ color: 'var(--on-char-2)' }}>
                Kitchens
              </span>
            </span>
          </Link>
          <button
            ref={closeBtn}
            type="button"
            className="burger drawer__close"
            onClick={() => {
              setOpen(false);
              openBtn.current?.focus();
            }}
          >
            <CloseIcon />
            <span className="sr-only">Close menu</span>
          </button>
        </div>
        <ul className="drawer__links">
          {[{ href: '/', label: 'Home' }, ...items, { href: '/search', label: 'Search' }].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href as Route}
                onClick={() => setOpen(false)}
                className="drawer__link"
                aria-current={(item.href === '/' ? pathname === '/' : isCurrent(pathname, item.href)) ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="drawer__foot on-dark">
          <Link href="/locations" className="btn" onClick={() => setOpen(false)}>
            Find a table
          </Link>
          <p style={{ margin: 0 }}>Four kitchens on the Ohio River</p>
        </div>
      </div>
    </>
  );
}
