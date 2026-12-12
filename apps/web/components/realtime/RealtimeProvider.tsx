'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useRouter } from 'next/navigation';
import { WsEvents, type OrderStatusPayload, type SaleCreatedPayload } from '@store/shared';
import { useToast } from '@/components/ui/use-toast';
import { formatCurrency } from '@/utils/format';

const SocketContext = createContext<Socket | null>(null);
export const useSocket = () => useContext(SocketContext);

const ORDER_MESSAGES: Partial<Record<OrderStatusPayload['status'], string>> = {
  PAID: 'Payment received – thank you! 🎉',
  SHIPPED: 'Your order has been shipped 🚚',
  DELIVERED: 'Your order was delivered 📦',
  CANCELLED: 'Your order was cancelled',
  EXPIRED: 'Your reservation expired and the items were released',
};

/**
 * One Socket.IO connection per tab. Logged-in users authenticate with a
 * short-lived token fetched from the API (cookies are httpOnly), which puts them
 * in their personal room and – for admins – in the live sales room.
 */
export default function RealtimeProvider({ userId, isAdmin, children }: { userId?: string; isAdmin?: boolean; children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    let s: Socket | undefined;
    let cancelled = false;
    (async () => {
      let token: string | undefined;
      if (userId) {
        const res = await fetch('/api/auth/socket-token', { method: 'POST' }).catch(() => null);
        if (res?.ok) token = ((await res.json()) as { token: string }).token;
      }
      if (cancelled) return;
      s = io(process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:4000', {
        transports: ['websocket'],
        // refresh the token on every reconnect
        auth: async (cb) => {
          if (!userId) return cb({});
          const r = await fetch('/api/auth/socket-token', { method: 'POST' }).catch(() => null);
          cb({ token: r?.ok ? ((await r.json()) as { token: string }).token : token });
        },
      });
      setSocket(s);
    })();
    return () => {
      cancelled = true;
      s?.disconnect();
    };
  }, [userId]);

  useEffect(() => {
    if (!socket) return;
    const onOrder = (p: OrderStatusPayload) => {
      const message = ORDER_MESSAGES[p.status];
      if (message) toast({ title: `Order #${p.orderId.slice(0, 8)}`, description: message });
      router.refresh();
    };
    const onSale = (p: SaleCreatedPayload) => {
      toast({ title: '💰 New sale', description: `${p.email} · ${formatCurrency(p.orderTotal)} · ${p.products} item(s)` });
      window.dispatchEvent(new CustomEvent('store:sale', { detail: p }));
    };
    socket.on(WsEvents.OrderStatus, onOrder);
    if (isAdmin) socket.on(WsEvents.SaleCreated, onSale);
    return () => {
      socket.off(WsEvents.OrderStatus, onOrder);
      socket.off(WsEvents.SaleCreated, onSale);
    };
  }, [socket, isAdmin, toast, router]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}
