import Link from 'next/link';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import OrderStatusBadge from '@/components/global/OrderStatusBadge';
import OrderStatusActions from '@/components/admin/OrderStatusActions';
import { fetchAdminOrders } from '@/lib/data';
import { formatCurrency } from '@/utils/format';

const FILTERS = ['', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'PENDING', 'EXPIRED'];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = '' } = await searchParams;
  const orders = await fetchAdminOrders(FILTERS.includes(status) ? status : '');

  return (
    <section>
      <div className='mb-4 flex flex-wrap gap-1'>
        {FILTERS.map((f) => (
          <Button key={f || 'all'} size='sm' variant={f === status ? 'default' : 'outline'} asChild>
            <Link href={f ? `/admin/orders?status=${f}` : '/admin/orders'} className='capitalize'>
              {f ? f.toLowerCase() : 'active'}
            </Link>
          </Button>
        ))}
      </div>
      <Table>
        <TableCaption>{orders.length} orders (latest 200)</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Items</TableHead>
            <TableHead>Total</TableHead>
            <TableHead className='hidden 2xl:table-cell'>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((o) => (
            <TableRow key={o.id}>
              <TableCell className='font-mono text-xs'>#{o.id.slice(0, 8)}</TableCell>
              <TableCell>{o.email}</TableCell>
              <TableCell className='max-w-48 truncate capitalize' title={o.items.map((i) => `${i.name} × ${i.amount}`).join(', ')}>
                {o.items.map((i) => `${i.name} × ${i.amount}`).join(', ')}
              </TableCell>
              <TableCell className='tabular-nums'>{formatCurrency(o.orderTotal)}</TableCell>
              <TableCell className='hidden 2xl:table-cell whitespace-nowrap text-sm'>{new Date(o.paidAt ?? o.createdAt).toLocaleDateString()}</TableCell>
              <TableCell>
                <OrderStatusBadge status={o.status} />
              </TableCell>
              <TableCell>
                <OrderStatusActions orderId={o.id} status={o.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
