'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SaleCreatedPayload } from '@store/shared';
import { formatCurrency } from '@/utils/format';
import { useSocket } from '../realtime/RealtimeProvider';

/** Sales pushed over WebSocket; also refreshes the (Redis-cached, invalidated) KPIs */
export default function LiveSalesFeed() {
  const [sales, setSales] = useState<SaleCreatedPayload[]>([]);
  const socket = useSocket();
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;
    const sync = () => setConnected(socket.connected);
    sync();
    socket.on('connect', sync);
    socket.on('disconnect', sync);
    return () => {
      socket.off('connect', sync);
      socket.off('disconnect', sync);
    };
  }, [socket]);

  useEffect(() => {
    const onSale = (e: Event) => {
      setSales((s) => [(e as CustomEvent<SaleCreatedPayload>).detail, ...s].slice(0, 8));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => router.refresh(), 800);
    };
    window.addEventListener('store:sale', onSale);
    return () => window.removeEventListener('store:sale', onSale);
  }, [router]);

  return (
    <div>
      <p className='flex items-center gap-2 text-sm text-muted-foreground'>
        <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
        {connected ? 'Live – waiting for new sales…' : 'Connecting…'}
      </p>
      <ul className='mt-3 space-y-2'>
        {sales.map((s) => (
          <li key={s.orderId} className='flex justify-between rounded-md border p-2 text-sm animate-in slide-in-from-top-2 fade-in'>
            <span className='truncate'>{s.email}</span>
            <span className='font-medium'>{formatCurrency(s.orderTotal)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
