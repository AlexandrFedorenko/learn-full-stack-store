import { StarIcon } from '@/components/icons';
import { fetchProductRating } from '@/lib/data';

async function ProductRating({ productId }: { productId: string }) {
  const { rating, count } = await fetchProductRating(productId);
  return (
    <a href='#reviews' className='mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground'>
      <span className='flex text-amber-500'>
        {[1, 2, 3, 4, 5].map((i) => (
          <StarIcon weight='fill' key={i} className={i <= Math.round(rating) ? 'h-3.5 w-3.5' : 'h-3.5 w-3.5 opacity-25'} />
        ))}
      </span>
      {rating ? rating.toFixed(1) : 'No rating'} · {count} review{count !== 1 && 's'}
    </a>
  );
}
export default ProductRating;
