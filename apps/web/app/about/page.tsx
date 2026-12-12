import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon, LeafIcon, PackageIcon, RulerIcon, ShieldCheckIcon, TruckIcon } from '@/components/icons';

export const metadata = { title: 'About us' };

const VALUES = [
  { icon: RulerIcon, title: 'Designed to last', text: 'Solid frames, honest materials and timeless shapes that outlive trends.' },
  { icon: LeafIcon, title: 'Responsibly made', text: 'Certified wood, recycled packaging and small-batch production.' },
  { icon: PackageIcon, title: 'Thoughtful details', text: 'Removable covers, tool-free assembly and spare parts for years.' },
];

export default function AboutPage() {
  return (
    <section>
      <div className='grid items-center gap-12 lg:grid-cols-2'>
        <div>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-primary'>Our story</p>
          <h1 className='mt-3 font-display text-5xl font-medium leading-tight'>Furniture for the way you actually live.</h1>
          <p className='mt-6 text-lg leading-8 text-muted-foreground'>
            Hearth started in a small workshop with a simple idea: a home should feel calm, warm and genuinely comfortable. Today we work with
            independent makers to bring you sofas, beds, chairs and lighting that are beautiful on day one and better on day one thousand.
          </p>
          <Link href='/products' className='group mt-8 inline-flex items-center gap-2 font-medium text-primary'>
            Explore the collection <ArrowRightIcon className='transition group-hover:translate-x-1' />
          </Link>
        </div>
        <div className='relative aspect-[4/3] overflow-hidden rounded-3xl'>
          <Image
            src='https://images.pexels.com/photos/276583/pexels-photo-276583.jpeg?auto=compress&cs=tinysrgb&w=1600'
            alt='Living room with a modular sofa'
            fill
            sizes='(max-width:1024px) 100vw, 50vw'
            className='object-cover'
          />
        </div>
      </div>

      <div className='mt-20 grid gap-4 md:grid-cols-3'>
        {VALUES.map(({ icon: Icon, title, text }) => (
          <div key={title} className='rounded-2xl border bg-card p-6'>
            <Icon weight='duotone' className='h-7 w-7 text-primary' />
            <h2 className='mt-4 text-lg font-semibold'>{title}</h2>
            <p className='mt-2 text-sm leading-6 text-muted-foreground'>{text}</p>
          </div>
        ))}
      </div>

      <div className='mt-20 grid gap-10 md:grid-cols-2'>
        <div id='delivery' className='scroll-mt-24'>
          <TruckIcon weight='duotone' className='h-7 w-7 text-primary' />
          <h2 className='mt-3 font-display text-3xl font-medium'>Delivery & returns</h2>
          <p className='mt-3 leading-7 text-muted-foreground'>
            Orders ship within 48 hours for a flat $5. Changed your mind? Return any item within 30 days in its original condition and we&apos;ll
            refund you in full.
          </p>
        </div>
        <div id='warranty' className='scroll-mt-24'>
          <ShieldCheckIcon weight='duotone' className='h-7 w-7 text-primary' />
          <h2 className='mt-3 font-display text-3xl font-medium'>5-year warranty</h2>
          <p className='mt-3 leading-7 text-muted-foreground'>
            Every frame, mechanism and fitting is covered for five years. If something isn&apos;t right, we&apos;ll repair or replace it.
          </p>
        </div>
      </div>
    </section>
  );
}
