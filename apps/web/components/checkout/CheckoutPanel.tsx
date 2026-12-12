'use client';
import { CircleNotchIcon, LockIcon, TimerIcon } from '@/components/icons';

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { loadStripe } from '@stripe/stripe-js';
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';
import { WsEvents, type OrderDto, type OrderStatusPayload } from '@store/shared';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { useSocket } from '../realtime/RealtimeProvider';
import { confirmMockPaymentAction } from '@/utils/actions';
import { formatCurrency } from '@/utils/format';

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

function useCountdown(expiresAt: string | null) {
  const [left, setLeft] = useState(() => (expiresAt ? new Date(expiresAt).getTime() - Date.now() : 0));
  useEffect(() => {
    if (!expiresAt) return;
    const t = setInterval(() => setLeft(new Date(expiresAt).getTime() - Date.now()), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  return Math.max(0, left);
}

export default function CheckoutPanel({ order, provider }: { order: OrderDto; provider: 'stripe' | 'mock' }) {
  const router = useRouter();
  const socket = useSocket();
  const [status, setStatus] = useState(order.status);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const left = useCountdown(order.expiresAt);
  const expired = status === 'EXPIRED' || status === 'CANCELLED' || (status === 'PENDING' && order.expiresAt !== null && left === 0);

  useEffect(() => {
    if (!socket) return;
    const onStatus = (p: OrderStatusPayload) => p.orderId === order.id && setStatus(p.status);
    socket.on(WsEvents.OrderStatus, onStatus);
    return () => {
      socket.off(WsEvents.OrderStatus, onStatus);
    };
  }, [socket, order.id]);

  useEffect(() => {
    if (status === 'PAID') router.push(`/orders?paid=${order.id}`);
  }, [status, order.id, router]);

  const clientSecret = useMemo(() => (typeof window === 'undefined' ? null : sessionStorage.getItem(`checkout:${order.id}`)), [order.id]);
  const fetchClientSecret = useCallback(async () => clientSecret ?? '', [clientSecret]);

  const mm = String(Math.floor(left / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, '0');

  return (
    <div className='grid gap-8 lg:grid-cols-5'>
      <Card className='p-6 lg:col-span-2 h-fit'>
        <h2 className='font-semibold text-lg'>Order summary</h2>
        <ul className='mt-4 space-y-2 text-sm'>
          {order.items.map((i) => (
            <li key={i.id} className='flex justify-between gap-4'>
              <span className='capitalize'>
                {i.name} × {i.amount}
              </span>
              <span>{formatCurrency(i.price * i.amount)}</span>
            </li>
          ))}
          <li className='flex justify-between text-muted-foreground'>
            <span>Tax</span>
            <span>{formatCurrency(order.tax)}</span>
          </li>
          <li className='flex justify-between text-muted-foreground'>
            <span>Shipping</span>
            <span>{formatCurrency(order.shipping)}</span>
          </li>
          <li className='flex justify-between font-semibold border-t pt-2'>
            <span>Total</span>
            <span>{formatCurrency(order.orderTotal)}</span>
          </li>
        </ul>
        {!expired && status === 'PENDING' && (
          <p className='mt-6 flex items-center gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200'>
            <TimerIcon /> Items reserved for {mm}:{ss}
          </p>
        )}
      </Card>

      <div className='lg:col-span-3'>
        {expired ? (
          <Card className='p-8 text-center'>
            <p className='text-lg font-medium'>This reservation has expired</p>
            <p className='mt-2 text-muted-foreground'>The items were released back to stock. Your cart is still saved.</p>
            <Button asChild className='mt-6'>
              <Link href='/cart'>Back to cart</Link>
            </Button>
          </Card>
        ) : provider === 'stripe' && stripePromise && clientSecret ? (
          <EmbeddedCheckoutProvider stripe={stripePromise} options={{ fetchClientSecret }}>
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        ) : provider === 'stripe' ? (
          <Card className='p-8 text-center'>
            <p>Payment session not found in this tab.</p>
            <Button asChild className='mt-6'>
              <Link href='/cart'>Restart checkout</Link>
            </Button>
          </Card>
        ) : (
          <Card className='p-8'>
            <div className='flex items-center justify-between'>
              <h2 className='font-semibold text-lg'>Payment</h2>
              <span className='rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200'>
                Demo
              </span>
            </div>
            <p className='mt-4 text-sm text-muted-foreground'>
              This store is running in demo mode — no card is charged. Confirm the order to complete your purchase.
            </p>
            {error && <p className='mt-4 text-sm text-destructive'>{error}</p>}
            <Button
              size='lg'
              className='mt-6 w-full'
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await confirmMockPaymentAction(order.id);
                  if (r.error) setError(r.error);
                  else setStatus('PAID');
                })
              }
            >
              {pending ? <CircleNotchIcon className='mr-2 h-4 w-4 animate-spin' /> : <LockIcon className='mr-2' />}
              Pay {formatCurrency(order.orderTotal)}
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
