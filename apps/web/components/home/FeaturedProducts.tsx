import { ArrowRightIcon } from '@/components/icons';
import Link from 'next/link';
import { fetchFeaturedProducts } from '@/lib/data';
import EmptyList from '../global/EmptyList';
import SectionTitle from '../global/SectionTitle';
import ProductsGrid from '../products/ProductsGrid';

async function FeaturedProducts() {
  const products = await fetchFeaturedProducts();

  if (products.length === 0) return <EmptyList />;
  
  return (
    <section className='pt-24'>
      <SectionTitle eyebrow='Editor’s picks' text='featured products' action={<Link href='/products' className='group inline-flex items-center gap-1.5 text-sm font-medium text-primary'>View all <ArrowRightIcon weight='bold' className='transition group-hover:translate-x-1' /></Link>} />
      <ProductsGrid products={products} />
    </section>
  );
}
export default FeaturedProducts;