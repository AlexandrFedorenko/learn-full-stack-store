'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import SelectProductAmount, { Mode } from './SelectProductAmount';
import FormContainer from '../form/FormContainer';
import { ProductSignInButton, SubmitButton } from '../form/Buttons';
import { addToCartAction } from '@/utils/actions';
import { useLiveStock } from '../realtime/hooks';
import { Button } from '../ui/button';

function AddToCart({ productId, stock: initialStock, isLoggedIn }: { productId: string; stock: number; isLoggedIn: boolean }) {
  const [amount, setAmount] = useState(1);
  const stock = useLiveStock(productId, initialStock);
  const pathname = usePathname();

  if (stock <= 0) {
    return (
      <Button disabled className='mt-8'>
        Out of stock
      </Button>
    );
  }
  return (
    <div className='mt-4'>
      <SelectProductAmount mode={Mode.SingleProduct} amount={Math.min(amount, stock)} setAmount={setAmount} max={stock} />
      {isLoggedIn ? (
        <FormContainer action={addToCartAction}>
          <input type='hidden' name='productId' value={productId} />
          <input type='hidden' name='amount' value={Math.min(amount, stock)} />
          <SubmitButton text='add to cart' size='default' className='mt-4 w-full rounded-full' />
        </FormContainer>
      ) : (
        <ProductSignInButton next={pathname} />
      )}
    </div>
  );
}
export default AddToCart;
