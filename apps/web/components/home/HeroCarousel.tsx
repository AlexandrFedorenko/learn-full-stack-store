import Image from 'next/image';
import hero2 from '@/public/images/hero2.jpg';
import hero3 from '@/public/images/hero3.jpg';

/** Editorial image collage instead of a generic slider */
function HeroCarousel() {
  return (
    <div className='relative hidden lg:grid h-[30rem] grid-cols-5 grid-rows-6 gap-4'>
      <div className='relative col-span-3 row-span-6 overflow-hidden rounded-3xl'>
        <Image src='https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg?auto=compress&cs=tinysrgb&w=1600' alt='Loft living room with a green sofa' fill priority sizes='40vw' className='object-cover' />
      </div>
      <div className='relative col-span-2 row-span-3 overflow-hidden rounded-3xl'>
        <Image src={hero2} alt='Cozy interior' fill sizes='25vw' className='object-cover' placeholder='blur' />
      </div>
      <div className='relative col-span-2 row-span-3 overflow-hidden rounded-3xl'>
        <Image src={hero3} alt='Modern furniture' fill sizes='25vw' className='object-cover' placeholder='blur' />
      </div>
      <div className='absolute -left-6 bottom-10 rounded-2xl border bg-background/90 px-4 py-3 shadow-xl backdrop-blur'>
        <p className='text-xs text-muted-foreground'>Rated by customers</p>
        <p className='font-display text-2xl font-semibold'>
          4.7<span className='text-base text-muted-foreground'>/5</span> <span className='text-amber-500'>★★★★★</span>
        </p>
      </div>
    </div>
  );
}
export default HeroCarousel;
