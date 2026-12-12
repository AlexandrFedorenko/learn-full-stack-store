'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '@/utils/format';

type Point = { date: string; revenue: number; orders: number };

const short = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Single series → no legend; crosshair tooltip carries the exact values */
export default function RevenueChart({ data }: { data: Point[] }) {
  return (
    <div className='h-72 w-full' role='img' aria-label='Revenue per day'>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id='rev' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stopColor='hsl(var(--primary))' stopOpacity={0.25} />
              <stop offset='100%' stopColor='hsl(var(--primary))' stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke='hsl(var(--border))' />
          <XAxis dataKey='date' tickFormatter={short} tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <YAxis tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} tickLine={false} axisLine={false} width={48} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <Tooltip
            cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as Point;
              return (
                <div className='rounded-md border bg-popover px-3 py-2 text-sm shadow-md'>
                  <p className='text-muted-foreground'>{short(p.date)}</p>
                  <p className='font-semibold'>{formatCurrency(p.revenue)}</p>
                  <p className='text-muted-foreground'>{p.orders} orders</p>
                </div>
              );
            }}
          />
          <Area type='monotone' dataKey='revenue' stroke='hsl(var(--primary))' strokeWidth={2} fill='url(#rev)' activeDot={{ r: 5, strokeWidth: 2, stroke: 'hsl(var(--background))' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
