'use client';

import { usePathname } from 'next/navigation';
import FormContainer from '../form/FormContainer';
import { toggleFavoriteAction } from '@/utils/actions';
import { CardSubmitButton } from '../form/Buttons';

function FavoriteToggleForm({ productId, isFavorite }: { productId: string; isFavorite: boolean }) {
  const pathname = usePathname();
  const toggleAction = toggleFavoriteAction.bind(null, { productId, pathname });
  return (
    <FormContainer action={toggleAction}>
      <CardSubmitButton isFavorite={isFavorite} />
    </FormContainer>
  );
}
export default FavoriteToggleForm;
