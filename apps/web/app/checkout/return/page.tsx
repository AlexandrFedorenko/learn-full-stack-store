import { redirect } from 'next/navigation';
import { api } from '@/lib/api/server';

/** Stripe redirects here; we verify the session server-side before trusting it */
export default async function CheckoutReturn({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  if (!session_id) redirect('/cart');
  const { orderId, state } = await api<{ orderId: string; state: string }>(`/payments/stripe/session-status?session_id=${encodeURIComponent(session_id)}`);
  redirect(state === 'complete' ? `/orders?paid=${orderId}` : `/checkout/${orderId}`);
}
