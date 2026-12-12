import Link from 'next/link';
import Container from './Container';
import Logo from '../navbar/Logo';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      ['All furniture', '/products'],
      ['Sofas', '/products?search=sofa'],
      ['Beds', '/products?search=bed'],
      ['Lighting', '/products?search=lamp'],
    ],
  },
  {
    title: 'Account',
    links: [
      ['Orders', '/orders'],
      ['Favorites', '/favorites'],
      ['Reviews', '/reviews'],
      ['Settings', '/account'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About us', '/about'],
      ['Delivery & returns', '/about#delivery'],
      ['Warranty', '/about#warranty'],
    ],
  },
];

export default function Footer() {
  return (
    <footer className='mt-24 border-t bg-muted/40'>
      <Container className='grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]'>
        <div>
          <Logo />
          <p className='mt-4 max-w-xs text-sm leading-6 text-muted-foreground'>
            Timeless furniture and lighting for calm, comfortable homes. Designed to last, delivered with care.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className='space-y-2.5 text-sm'>
            <p className='font-semibold'>{col.title}</p>
            {col.links.map(([label, href]) => (
              <Link key={href} href={href} className='block text-muted-foreground transition hover:text-foreground'>
                {label}
              </Link>
            ))}
          </div>
        ))}
      </Container>
      <div className='border-t'>
        <Container className='flex flex-wrap items-center justify-between gap-2 py-5 text-xs text-muted-foreground'>
          <p>© {new Date().getFullYear()} Hearth Home Ltd. All rights reserved.</p>
          <p>Free returns within 30 days · Secure checkout</p>
        </Container>
      </div>
    </footer>
  );
}
