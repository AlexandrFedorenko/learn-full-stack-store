import Link from 'next/link';
import { Suspense } from 'react';
import Container from '../global/Container';
import CartButton from './CartButton';
import DarkMode from './DarkMode';
import LinksDropdown from './LinksDropdown';
import Logo from './Logo';
import NavSearch from './NavSearch';

const NAV = [
  { href: '/products', label: 'Shop' },
  { href: '/products?mode=semantic', label: 'AI search' },
  { href: '/about', label: 'About' },
];

function NavBar() {
  return (
    <header className='sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg supports-[backdrop-filter]:bg-background/70'>
      <Container className='flex flex-wrap items-center gap-x-6 gap-y-3 py-3'>
        <Logo />
        <nav className='hidden md:flex items-center gap-1 text-sm'>
          {NAV.map((l) => (
            <Link key={l.href} href={l.href} className='rounded-full px-3 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground'>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className='order-last w-full sm:order-none sm:w-auto sm:flex-1 sm:flex sm:justify-end'>
          <Suspense>
            <NavSearch />
          </Suspense>
        </div>
        <div className='ml-auto flex items-center gap-2 sm:ml-0'>
          <CartButton />
          <DarkMode />
          <LinksDropdown />
        </div>
      </Container>
    </header>
  );
}
export default NavBar;
