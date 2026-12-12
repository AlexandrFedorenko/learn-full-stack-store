import { notFound, redirect } from 'next/navigation';
import SectionTitle from '@/components/global/SectionTitle';
import CheckoutPanel from '@/components/checkout/CheckoutPanel';
import { fetchMyOrder } from '@/lib/data';
import { api } from '@/lib/api/server';

export default async function CheckoutPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  // malformed ids would hit the API's ParseUUIDPipe (400) – treat them as "not found"
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) notFound();
  const [order, { provider }] = await Promise.all([fetchMyOrder(orderId), api<{ provider: 'stripe' | 'mock' }>('/payments/config')]);
  if (!order) notFound();
  if (order.status !== 'PENDING' && order.status !== 'EXPIRED' && order.status !== 'CANCELLED') redirect('/orders');
  return (
    <>
      <SectionTitle text='checkout' />
      <div className='mt-8'>
        <CheckoutPanel order={order} provider={provider} />
      </div>
    </>
  );
}
