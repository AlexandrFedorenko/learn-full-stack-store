'use client';

import { useLiveStock, useProductViewers } from './hooks';
import { cn } from '@/lib/utils';

export function StockBadge({ productId, stock: initial, className }: { productId: string; stock: number; className?: string }) {
  const stock = useLiveStock(productId, initial);
  const [label, tone] =
    stock <= 0
      ? ['Out of stock', 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300']
      : stock <= 5
        ? [`Only ${stock} left`, 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300']
        : ['In stock', 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'];
  return (
    <span key={stock} className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium animate-in fade-in', tone, className)}>
      {label}
    </span>
  );
}

export function LiveViewers({ productId }: { productId: string }) {
  const viewers = useProductViewers(productId);
  if (viewers < 1) return null;
  return (
    <p className='mt-3 flex items-center gap-2 text-sm text-muted-foreground'>
      <span className='relative flex h-2.5 w-2.5'>
        <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75' />
        <span className='relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500' />
      </span>
      {viewers === 1 ? 'You are viewing this right now' : `${viewers} people are viewing this right now`}
    </p>
  );
}
