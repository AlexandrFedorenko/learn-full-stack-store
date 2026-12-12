import type { ProductDto } from '@store/shared';
import { formatCurrency } from '@/utils/format';
import Link from 'next/link';
import Image from 'next/image';
import FavoriteToggleForm from './FavoriteToggleForm';
import { CardSignInButton } from '../form/Buttons';
import { StockBadge } from '../realtime/LiveStock';
import { getCurrentUser } from '@/lib/session';
import { fetchFavoriteIds } from '@/lib/data';

async function ProductsGrid({ products, className = 'pt-10' }: { products: ProductDto[]; className?: string }) {
  const user = await getCurrentUser();
  const favorites = user ? await fetchFavoriteIds() : new Set<string>();

  return (
    <div className={`${className} grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3`}>
      {products.map((product, i) => (
        <article key={product.id} className='group relative'>
          <Link href={`/products/${product.id}`} className='block'>
            <div className='relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted'>
              <Image
                src={product.image}
                alt={product.name}
                fill
                sizes='(max-width:640px) 100vw,(max-width:1024px) 50vw,33vw'
                priority={i < 3}
                className='object-cover transition duration-700 group-hover:scale-105'
              />
              <div className='absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition group-hover:opacity-100' />
              {product.featured && (
                <span className='absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur'>
                  Featured
                </span>
              )}
            </div>
            <div className='mt-4 flex items-start justify-between gap-3'>
              <div className='min-w-0'>
                <p className='text-xs uppercase tracking-wider text-muted-foreground'>{product.company}</p>
                <h2 className='mt-0.5 truncate text-base font-medium capitalize'>{product.name}</h2>
              </div>
              <p className='font-display text-lg font-semibold tabular-nums'>{formatCurrency(product.price)}</p>
            </div>
            <StockBadge productId={product.id} stock={product.stock} className='mt-2' />
          </Link>
          <div className='absolute right-3 top-3 [&_button]:rounded-full [&_button]:bg-background/90 [&_button]:backdrop-blur [&_a]:rounded-full [&_a]:bg-background/90'>
            {user ? <FavoriteToggleForm productId={product.id} isFavorite={favorites.has(product.id)} /> : <CardSignInButton />}
          </div>
        </article>
      ))}
    </div>
  );
}
export default ProductsGrid;
