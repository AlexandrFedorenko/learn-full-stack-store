import { StarIcon } from '@/components/icons';

function Rating({ rating }: { rating: number }) {
  const stars = Array.from({ length: 5 }, (_, i) => i + 1 <= rating);

  return (
    <div className='flex items-center gap-x-1'>
      {stars.map((isFilled, i) => {
        const className = `w-3 h-3 ${
          isFilled ? 'text-amber-500' : 'text-muted-foreground/40'
        }`;
        return isFilled ? (
          <StarIcon weight='fill' className={className} key={i} />
        ) : (
          <StarIcon className={className} key={i} />
        );
      })}
    </div>
  );
}

export default Rating;