import { HandbagIcon } from '@/components/icons';
import Link from 'next/link';
import { Button } from '../ui/button';
import { fetchCartCount } from '@/lib/data';

async function CartButton() {
  const numItemsInCart = await fetchCartCount();
  return (
    <Button asChild variant='ghost' size='icon' className='relative rounded-full'>
      <Link href='/cart' aria-label='Cart'>
        <HandbagIcon className='h-5 w-5' />
        {numItemsInCart > 0 && (
          <span className='absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full h-5 min-w-5 px-1 ring-2 ring-background flex justify-center items-center text-xs'>
            {numItemsInCart}
          </span>
        )}
      </Link>
    </Button>
  );
}
export default CartButton;
