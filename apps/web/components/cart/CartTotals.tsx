import type { CartDto } from '@store/shared';
import { Card, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/utils/format';
import CheckoutButton from '../checkout/CheckoutButton';

function CartTotals({ cart }: { cart: CartDto }) {
  return (
    <div>
      <Card className='p-6 rounded-2xl'>
        <CartTotalRow label='Subtotal' amount={cart.cartTotal} />
        <CartTotalRow label='Shipping' amount={cart.shipping} />
        <CartTotalRow label='Tax (10%)' amount={cart.tax} />
        <CardTitle className='mt-8'>
          <CartTotalRow label='Order Total' amount={cart.orderTotal} lastRow />
        </CardTitle>
      </Card>
      <CheckoutButton />
      <p className='mt-3 text-xs text-muted-foreground text-center'>Items are reserved for you during checkout.</p>
    </div>
  );
}

function CartTotalRow({ label, amount, lastRow }: { label: string; amount: number; lastRow?: boolean }) {
  return (
    <>
      <p className='flex justify-between text-sm'>
        <span>{label}</span>
        <span>{formatCurrency(amount)}</span>
      </p>
      {lastRow ? null : <Separator className='my-2' />}
    </>
  );
}

export default CartTotals;
