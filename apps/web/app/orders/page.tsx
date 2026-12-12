import { CheckCircleIcon } from '@/components/icons';
import Image from 'next/image';
import SectionTitle from '@/components/global/SectionTitle';
import OrderStatusBadge from '@/components/global/OrderStatusBadge';
import { Card } from '@/components/ui/card';
import { fetchMyOrders } from '@/lib/data';
import { formatCurrency, formatDate } from '@/utils/format';

/** Statuses update live: the RealtimeProvider calls router.refresh() on `order.status` events */
export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const [{ paid }, orders] = await Promise.all([searchParams, fetchMyOrders()]);

  return (
    <>
      <SectionTitle text='Your Orders' />
      {paid && (
        <div className='mt-6 flex items-center gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'>
          <CheckCircleIcon className='h-5 w-5' />
          Payment successful! A confirmation email is on its way.
        </div>
      )}
      {orders.length === 0 && <p className='mt-8 text-muted-foreground'>No orders yet.</p>}
      <div className='mt-8 grid gap-4'>
        {orders.map((o) => (
          <Card key={o.id} className={`p-5 ${o.id === paid ? 'ring-2 ring-emerald-400' : ''}`}>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div className='flex items-center gap-3'>
                <span className='font-mono text-sm'>#{o.id.slice(0, 8)}</span>
                <OrderStatusBadge status={o.status} />
              </div>
              <div className='text-sm text-muted-foreground'>{formatDate(new Date(o.paidAt ?? o.createdAt))}</div>
            </div>
            <div className='mt-4 flex flex-wrap items-center justify-between gap-4'>
              <div className='flex -space-x-3'>
                {o.items.map((i) => (
                  <div key={i.id} className='relative h-12 w-12 overflow-hidden rounded-full border-2 border-background' title={`${i.name} × ${i.amount}`}>
                    <Image src={i.image} alt={i.name} fill sizes='48px' className='object-cover' />
                  </div>
                ))}
              </div>
              <div className='text-right'>
                <p className='text-sm text-muted-foreground'>
                  {o.products} item{o.products !== 1 && 's'} · tax {formatCurrency(o.tax)} · shipping {formatCurrency(o.shipping)}
                </p>
                <p className='font-semibold'>{formatCurrency(o.orderTotal)}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
