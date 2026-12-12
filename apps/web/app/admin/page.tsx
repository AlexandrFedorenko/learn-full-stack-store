import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import RevenueChart from '@/components/admin/RevenueChart';
import LiveSalesFeed from '@/components/admin/LiveSalesFeed';
import OrderStatusBadge from '@/components/global/OrderStatusBadge';
import { fetchAnalytics } from '@/lib/data';
import { formatCurrency } from '@/utils/format';

const RANGES = [7, 30, 90];

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = RANGES.includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const a = await fetchAnalytics(days);
  const maxRevenue = Math.max(...a.topProducts.map((p) => p.revenue), 1);

  const kpis = [
    { label: 'Revenue', value: formatCurrency(a.totals.revenue) },
    { label: 'Orders', value: a.totals.orders.toLocaleString() },
    { label: 'Avg. order value', value: formatCurrency(a.totals.averageOrderValue) },
    { label: 'Items sold', value: a.totals.itemsSold.toLocaleString() },
    { label: 'New customers', value: a.totals.newCustomers.toLocaleString() },
    { label: 'Checkout conversion', value: `${a.totals.conversionRate}%` },
  ];

  return (
    <section className='grid gap-6'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <h1 className='text-2xl font-semibold'>Overview</h1>
        <div className='flex gap-1'>
          {RANGES.map((r) => (
            <Button key={r} size='sm' variant={r === days ? 'default' : 'outline'} asChild>
              <Link href={`/admin?days=${r}`}>{r} days</Link>
            </Button>
          ))}
        </div>
      </div>

      <div className='grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6'>
        {kpis.map((k) => (
          <Card key={k.label} className='p-4'>
            <p className='text-xs text-muted-foreground'>{k.label}</p>
            <p className='mt-1 text-xl font-semibold tabular-nums'>{k.value}</p>
          </Card>
        ))}
      </div>

      <div className='grid gap-6 xl:grid-cols-3'>
        <Card className='xl:col-span-2'>
          <CardHeader>
            <CardTitle className='text-base'>Revenue per day</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueChart data={a.revenueByDay} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Live sales</CardTitle>
          </CardHeader>
          <CardContent>
            <LiveSalesFeed />
          </CardContent>
        </Card>
      </div>

      <div className='grid gap-6 lg:grid-cols-3'>
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Top products</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-3'>
            {a.topProducts.map((p) => (
              <div key={p.productId} className='flex items-center gap-3'>
                <div className='relative h-9 w-9 shrink-0 overflow-hidden rounded'>
                  <Image src={p.image} alt={p.name} fill sizes='36px' className='object-cover' />
                </div>
                <div className='min-w-0 flex-1'>
                  <div className='flex justify-between text-sm'>
                    <span className='truncate capitalize'>{p.name}</span>
                    <span className='tabular-nums'>{formatCurrency(p.revenue)}</span>
                  </div>
                  <div className='mt-1 h-1.5 rounded-full bg-muted'>
                    <div className='h-1.5 rounded-full bg-primary' style={{ width: `${(p.revenue / maxRevenue) * 100}%` }} />
                  </div>
                  <p className='mt-0.5 text-xs text-muted-foreground'>{p.units} units</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Low stock</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-2'>
            {a.lowStock.length === 0 && <p className='text-sm text-muted-foreground'>All good 👍</p>}
            {a.lowStock.map((p) => (
              <Link key={p.id} href={`/admin/products/${p.id}/edit`} className='flex justify-between rounded-md border p-2 text-sm hover:bg-muted'>
                <span className='capitalize'>{p.name}</span>
                <span className={p.stock === 0 ? 'font-medium text-red-600' : 'text-amber-600'}>{p.stock === 0 ? 'out of stock' : `${p.stock} left`}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Orders by status</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-2'>
            {a.statusBreakdown
              .sort((x, y) => y.count - x.count)
              .map((s) => (
                <div key={s.status} className='flex items-center justify-between text-sm'>
                  <OrderStatusBadge status={s.status} />
                  <span className='tabular-nums'>{s.count}</span>
                </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
