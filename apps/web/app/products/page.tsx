import ProductsContainer from '@/components/products/ProductsContainer';

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ layout?: string; search?: string; mode?: string }> }) {
  const sp = await searchParams;
  return <ProductsContainer layout={sp.layout || 'grid'} search={sp.search || ''} mode={sp.mode === 'semantic' ? 'semantic' : 'text'} />;
}
