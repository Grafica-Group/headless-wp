import Link from 'next/link';
import { SITE } from '@/lib/site';
import { Logo } from './Logo';
import { SearchIcon } from './Icons';
import { MobileNav } from './MobileNav';
import { NavLinks } from './NavLinks';

export function Header() {
  return (
    <header className="header">
      <div className="wrap header__inner">
        <Logo />
        <nav className="nav" aria-label="Main">
          <NavLinks items={SITE.nav} />
          <Link href="/search" className="nav__search" aria-label="Search the site">
            <SearchIcon />
          </Link>
          <Link href="/locations" className="btn nav__cta">
            Find a table
          </Link>
          <MobileNav items={SITE.nav} />
        </nav>
      </div>
    </header>
  );
}
