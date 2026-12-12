import { fetchProductReviews } from '@/lib/data';
import ReviewCard from './ReviewCard';
import SectionTitle from '../global/SectionTitle';

async function ProductReviews({ productId }: { productId: string }) {
  const reviews = await fetchProductReviews(productId);
  return (
    <div id='reviews' className='mt-16 scroll-mt-24'>
      <SectionTitle text='product reviews' />
      {reviews.length === 0 && <p className='my-8 text-muted-foreground'>No reviews yet – be the first!</p>}
      <div className='grid md:grid-cols-2 gap-8 my-8'>
        {reviews.map((r) => (
          <ReviewCard key={r.id} reviewInfo={{ comment: r.comment, rating: r.rating, name: r.author.name, image: r.author.avatarUrl ?? '' }} />
        ))}
      </div>
    </div>
  );
}
export default ProductReviews;
