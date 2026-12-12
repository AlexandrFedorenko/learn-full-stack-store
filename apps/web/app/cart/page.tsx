import Link from 'next/link';
import CartItemsList from '@/components/cart/CartItemsList';
import CartTotals from '@/components/cart/CartTotals';
import SectionTitle from '@/components/global/SectionTitle';
import { Button } from '@/components/ui/button';
import { fetchCart } from '@/lib/data';

export default async function CartPage() {
  const cart = await fetchCart();
  if (cart.items.length === 0) {
    return (
      <>
        <SectionTitle text='Empty cart' />
        <Button asChild className='mt-8'>
          <Link href='/products'>Browse products</Link>
        </Button>
      </>
    );
  }
  return (
    <>
      <SectionTitle text='Shopping Cart' />
      <div className='mt-8 grid gap-4 lg:grid-cols-12'>
        <div className='lg:col-span-8'>
          <CartItemsList items={cart.items} />
        </div>
        <div className='lg:col-span-4 lg:pl-4'>
          <CartTotals cart={cart} />
        </div>
      </div>
    </>
  );
}
