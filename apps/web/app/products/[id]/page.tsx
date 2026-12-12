import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import BreadCrumbs from '@/components/single-product/BreadCrumbs';
import { formatCurrency } from '@/utils/format';
import FavoriteToggleButton from '@/components/products/FavoriteToggleButton';
import AddToCart from '@/components/single-product/AddToCart';
import ProductRating from '@/components/single-product/ProductRating';
import ShareButton from '@/components/single-product/ShareButton';
import SubmitReview from '@/components/reviews/SubmitReview';
import ProductReviews from '@/components/reviews/ProductReviews';
import ReviewSummary from '@/components/reviews/ReviewSummary';
import SectionTitle from '@/components/global/SectionTitle';
import ProductsGrid from '@/components/products/ProductsGrid';
import { LiveViewers, StockBadge } from '@/components/realtime/LiveStock';
import { fetchMyReviewForProduct, fetchProduct, fetchSimilarProducts } from '@/lib/data';
import { getCurrentUser } from '@/lib/session';

async function SimilarProducts({ productId }: { productId: string }) {
  const similar = await fetchSimilarProducts(productId);
  if (!similar.length) return null;
  return (
    <div className='mt-16'>
      <SectionTitle text='you may also like' />
      <ProductsGrid products={similar.slice(0, 3)} className='pt-8' />
    </div>
  );
}

export default async function SingleProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, user] = await Promise.all([fetchProduct(id), getCurrentUser()]);
  if (!product) notFound();
  const canReview = user && !(await fetchMyReviewForProduct(id));

  return (
    <section>
      <BreadCrumbs name={product.name} />
      <div className='mt-6 grid gap-y-8 lg:grid-cols-2 lg:gap-x-16'>
        <div className='relative aspect-[4/3] lg:aspect-auto lg:min-h-[32rem] overflow-hidden rounded-3xl bg-muted'>
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes='(max-width:768px) 100vw,(max-width:1200px) 50vw,33vw'
            priority
            className='object-cover'
          />
        </div>
        <div className='lg:py-4'>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-primary'>{product.company}</p>
          <div className='mt-2 flex items-start justify-between gap-4'>
            <h1 className='font-display text-4xl font-medium capitalize leading-tight md:text-5xl'>{product.name}</h1>
            <div className='flex shrink-0 items-center gap-x-2 pt-2 [&_button]:rounded-full [&_a]:rounded-full'>
              <FavoriteToggleButton productId={id} />
              <ShareButton name={product.name} productId={id} />
            </div>
          </div>
          <ProductRating productId={id} />
          <div className='mt-6 flex items-center gap-3'>
            <p className='font-display text-3xl font-semibold tabular-nums'>{formatCurrency(product.price)}</p>
            <StockBadge productId={id} stock={product.stock} />
          </div>
          <LiveViewers productId={id} />
          <p className='mt-6 max-w-prose leading-8 text-muted-foreground'>{product.description}</p>
          <div className='mt-8 rounded-2xl border bg-card p-5'>
            <AddToCart productId={id} stock={product.stock} isLoggedIn={!!user} />
          </div>
          <ul className='mt-6 grid grid-cols-3 gap-3 text-center text-xs text-muted-foreground'>
            <li className='rounded-xl bg-muted/60 p-3'>🚚 Ships in 48h</li>
            <li className='rounded-xl bg-muted/60 p-3'>↩︎ 30-day returns</li>
            <li className='rounded-xl bg-muted/60 p-3'>🛡 5-year warranty</li>
          </ul>
        </div>
      </div>
      <Suspense>
        <ReviewSummary productId={id} />
      </Suspense>
      <ProductReviews productId={id} />
      {canReview && <SubmitReview productId={id} />}
      <Suspense>
        <SimilarProducts productId={id} />
      </Suspense>
    </section>
  );
}
