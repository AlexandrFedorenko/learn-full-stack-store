import { ArrowRightIcon, SparkleIcon } from '@/components/icons';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import HeroCarousel from './HeroCarousel';

function Hero() {
  return (
    <section className='grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center'>
      <div>
        <Link
          href='/products?mode=semantic'
          className='group inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm transition hover:border-primary hover:text-foreground'
        >
          <SparkleIcon weight='fill' className='text-primary' /> New: search by describing what you need <ArrowRightIcon className='transition group-hover:translate-x-0.5' />
        </Link>
        <h1 className='mt-6 max-w-2xl font-display text-5xl font-medium leading-[1.05] sm:text-6xl xl:text-7xl'>
          Furniture that makes a house feel like <em className='text-primary not-italic font-semibold'>home</em>.
        </h1>
        <p className='mt-6 max-w-xl text-lg leading-8 text-muted-foreground'>
          Thoughtfully designed sofas, beds, chairs and lighting — built to last, delivered to your door, and picked with the help of a friendly AI assistant.
        </p>
        <div className='mt-10 flex flex-wrap gap-3'>
          <Button asChild size='lg' className='group rounded-full px-7 h-12 text-base'>
            <Link href='/products'>
              Shop the collection <ArrowRightIcon weight='bold' className='ml-2 h-4 w-4 transition group-hover:translate-x-1' />
            </Link>
          </Button>
          <Button asChild size='lg' variant='outline' className='rounded-full px-7 h-12 text-base'>
            <Link href='/products?mode=semantic'><SparkleIcon className='mr-2 h-4 w-4 text-primary' />Try AI search</Link>
          </Button>
        </div>
        <dl className='mt-12 grid max-w-md grid-cols-3 gap-6 border-t pt-6'>
          {[
            ['20+', 'designer pieces'],
            ['48h', 'dispatch'],
            ['5 yr', 'warranty'],
          ].map(([v, l]) => (
            <div key={l}>
              <dt className='font-display text-2xl font-semibold'>{v}</dt>
              <dd className='text-xs text-muted-foreground'>{l}</dd>
            </div>
          ))}
        </dl>
      </div>
      <HeroCarousel />
    </section>
  );
}
export default Hero;
