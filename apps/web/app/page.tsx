import { ArrowRightIcon } from '@/components/icons';
import { Suspense } from 'react';
import Link from 'next/link';
import FeaturedProducts from '@/components/home/FeaturedProducts';
import Hero from '@/components/home/Hero';
import Features from '@/components/home/Features';
import LoadingContainer from '@/components/global/LoadingContainer';

export default function HomePage() {
  return (
    <>
      <Hero />
      <Features />
      <Suspense fallback={<LoadingContainer />}>
        <FeaturedProducts />
      </Suspense>
      <section className='mt-24 overflow-hidden rounded-3xl bg-foreground px-8 py-14 text-background md:px-14'>
        <p className='text-xs font-semibold uppercase tracking-[0.2em] text-primary'>Not sure where to start?</p>
        <h2 className='mt-3 max-w-2xl font-display text-4xl font-medium'>Tell our assistant about your space — it will pick pieces that fit.</h2>
        <p className='mt-4 max-w-xl text-background/70'>Tap the assistant button in the corner and ask anything, like “a sofa for a small apartment under $1000”.</p>
        <Link href='/products?mode=semantic' className='group mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90'>
          Or try AI search <ArrowRightIcon weight='bold' className='transition group-hover:translate-x-1' />
        </Link>
      </section>
    </>
  );
}
