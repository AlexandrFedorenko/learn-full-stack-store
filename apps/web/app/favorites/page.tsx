import { fetchFavorites } from '@/lib/data';
import SectionTitle from '@/components/global/SectionTitle';
import ProductsGrid from '@/components/products/ProductsGrid';

export default async function FavoritesPage() {
  const favorites = await fetchFavorites();
  if (favorites.length === 0) return <SectionTitle text='You have no favorites yet.' />;
  return (
    <div>
      <SectionTitle text='Favorites' />
      <ProductsGrid products={favorites.map((f) => f.product)} />
    </div>
  );
}
