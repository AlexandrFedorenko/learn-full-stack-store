import Link from 'next/link';

function Logo() {
  return (
    <Link href='/' className='group flex items-center gap-2' aria-label='Hearth home'>
      <span className='flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition group-hover:rotate-6'>
        <svg viewBox='0 0 24 24' className='h-5 w-5' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
          <path d='M3 11l9-7 9 7' />
          <path d='M5 10v10h14V10' />
          <path d='M10 20v-5h4v5' />
        </svg>
      </span>
      <span className='font-display text-2xl font-semibold tracking-tight'>Hearth</span>
    </Link>
  );
}
export default Logo;
