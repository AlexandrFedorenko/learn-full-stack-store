import { CardSignInButton } from '../form/Buttons';
import FavoriteToggleForm from './FavoriteToggleForm';
import { getCurrentUser } from '@/lib/session';
import { fetchFavoriteIds } from '@/lib/data';

/** Standalone version (single product page). Grids pass `isFavorite` directly to avoid N requests. */
async function FavoriteToggleButton({ productId }: { productId: string }) {
  if (!(await getCurrentUser())) return <CardSignInButton />;
  const ids = await fetchFavoriteIds();
  return <FavoriteToggleForm productId={productId} isFavorite={ids.has(productId)} />;
}
export default FavoriteToggleButton;
