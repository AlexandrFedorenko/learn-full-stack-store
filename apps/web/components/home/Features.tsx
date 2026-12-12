import { PulseIcon, ShieldCheckIcon, SparkleIcon, TruckIcon } from '@/components/icons';

const FEATURES = [
  { icon: SparkleIcon, title: 'AI shopping assistant', text: 'Describe your room – get suggestions from our real catalog.' },
  { icon: PulseIcon, title: 'Live stock', text: 'See exactly what’s in stock – updated the moment it changes.' },
  { icon: ShieldCheckIcon, title: 'Held at checkout', text: 'Your items are held for you while you pay. No surprises.' },
  { icon: TruckIcon, title: 'Free returns', text: '30 days to decide. Flat $5 shipping on every order.' },
];

export default function Features() {
  return (
    <section className='mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      {FEATURES.map(({ icon: Icon, title, text }) => (
        <div key={title} className='rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-md'>
          <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary'>
            <Icon weight='duotone' className='h-5 w-5' />
          </span>
          <h3 className='mt-4 font-semibold'>{title}</h3>
          <p className='mt-1 text-sm text-muted-foreground'>{text}</p>
        </div>
      ))}
    </section>
  );
}
