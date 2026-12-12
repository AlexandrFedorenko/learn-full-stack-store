import type { OrderStatus } from '@store/shared';
import { cn } from '@/lib/utils';

const TONES: Record<OrderStatus, string> = {
  PENDING: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  PAID: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  SHIPPED: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  DELIVERED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  CANCELLED: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  EXPIRED: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
};

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium capitalize', TONES[status])}>{status.toLowerCase()}</span>;
}
