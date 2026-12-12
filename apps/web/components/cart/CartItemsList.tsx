import type { CartItemDto } from '@store/shared';
import { Card } from '@/components/ui/card';
import { FirstColumn, SecondColumn, FourthColumn } from './CartItemColumns';
import ThirdColumn from './ThirdColumn';
import { StockBadge } from '../realtime/LiveStock';

function CartItemsList({ items }: { items: CartItemDto[] }) {
  return (
    <div>
      {items.map(({ id, amount, product }) => (
        <Card key={id} className='flex flex-col gap-y-4 md:flex-row flex-wrap p-6 mb-8 gap-x-4'>
          <FirstColumn image={product.image} name={product.name} />
          <div>
            <SecondColumn name={product.name} company={product.company} productId={product.id} />
            <StockBadge productId={product.id} stock={product.stock} className='mt-2' />
          </div>
          <ThirdColumn id={id} quantity={amount} max={product.stock} />
          <FourthColumn price={product.price * amount} />
        </Card>
      ))}
    </div>
  );
}
export default CartItemsList;
