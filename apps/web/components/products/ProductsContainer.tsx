import { RowsIcon, SparkleIcon, SquaresFourIcon } from '@/components/icons';
import ProductsGrid from './ProductsGrid';
import ProductsList from './ProductsList';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { fetchProducts } from '@/lib/data';
import Link from 'next/link';

async function ProductsContainer({ layout, search, mode }: { layout: string; search: string; mode: 'text' | 'semantic' }) {
  const { items: products, total, mode: usedMode } = await fetchProducts(search, mode);
  const qs = (patch: Record<string, string>) => `/products?${new URLSearchParams({ layout, mode, ...(search && { search }), ...patch })}`;

  return (
    <>
      <section>
        <p className='text-xs font-semibold uppercase tracking-[0.2em] text-primary'>The collection</p>
        <h1 className='mt-2 font-display text-4xl md:text-5xl font-medium'>{search ? 'Search results' : 'Shop all furniture'}</h1>
        <div className='mt-6 flex flex-wrap gap-4 justify-between items-center'>
          <div>
            <h4 className='text-sm text-muted-foreground'>
              {total} product{total !== 1 && 's'}
              {search && <span className='text-muted-foreground font-normal'> for “{search}”</span>}
            </h4>
            {mode === 'semantic' && usedMode === 'text' && search && (
              <p className='text-xs text-amber-600'>Smart search is unavailable right now – showing keyword results</p>
            )}
          </div>
          <div className='flex gap-x-2 items-center'>
            <Button variant={mode === 'semantic' ? 'default' : 'outline'} size='sm' className='rounded-full' asChild title='Describe what you need in your own words'>
              <Link href={qs({ mode: mode === 'semantic' ? 'text' : 'semantic' })}>
                <SparkleIcon className='mr-1' /> AI search {mode === 'semantic' ? 'on' : 'off'}
              </Link>
            </Button>
            <Button variant={layout === 'grid' ? 'default' : 'ghost'} size='icon' className='rounded-full' asChild aria-label='Grid layout'>
              <Link href={qs({ layout: 'grid' })}>
                <SquaresFourIcon />
              </Link>
            </Button>
            <Button variant={layout === 'list' ? 'default' : 'ghost'} size='icon' className='rounded-full' asChild aria-label='List layout'>
              <Link href={qs({ layout: 'list' })}>
                <RowsIcon />
              </Link>
            </Button>
          </div>
        </div>
        {mode === 'semantic' && !search && (
          <p className='mt-3 text-sm text-muted-foreground'>
            Try describing what you need, e.g. <i>“something cozy for reading in the evening”</i> or <i>“seat for working from home”</i>.
          </p>
        )}
        <Separator className='mt-4' />
      </section>

      <div>
        {total === 0 ? (
          <h5 className='text-2xl mt-16'>Sorry, no products matched your search...</h5>
        ) : layout === 'grid' ? (
          <ProductsGrid products={products} />
        ) : (
          <ProductsList products={products} />
        )}
      </div>
    </>
  );
}
export default ProductsContainer;
