'use client';
import { XIcon } from '@/components/icons';

import { useTransition } from 'react';
import type { OrderStatus } from '@store/shared';
import { Button } from '../ui/button';
import { useToast } from '../ui/use-toast';
import { updateOrderStatusAction } from '@/utils/actions';

const NEXT: Partial<Record<OrderStatus, { to: 'SHIPPED' | 'DELIVERED'; label: string }>> = {
  PAID: { to: 'SHIPPED', label: 'Mark shipped' },
  SHIPPED: { to: 'DELIVERED', label: 'Mark delivered' },
};

export default function OrderStatusActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const next = NEXT[status];
  const run = (to: 'SHIPPED' | 'DELIVERED' | 'CANCELLED') =>
    start(async () => {
      const r = await updateOrderStatusAction(orderId, to);
      toast({ description: r.message, variant: r.ok ? 'default' : 'destructive' });
    });

  return (
    <div className='flex gap-1 whitespace-nowrap'>
      {next && (
        <Button size='sm' variant='outline' disabled={pending} onClick={() => run(next.to)}>
          {next.label}
        </Button>
      )}
      {(status === 'PAID' || status === 'SHIPPED') && (
        <Button size='icon' variant='ghost' className='h-8 w-8 text-destructive' title='Cancel order' aria-label='Cancel order' disabled={pending} onClick={() => confirm('Cancel this order and return items to stock?') && run('CANCELLED')}>
          <XIcon />
        </Button>
      )}
    </div>
  );
}
