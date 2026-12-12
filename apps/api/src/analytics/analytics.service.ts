import { Injectable } from '@nestjs/common';
import type { AnalyticsDto, OrderStatus } from '@store/shared';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../redis/redis.module';

const SOLD: OrderStatus[] = ['PAID', 'SHIPPED', 'DELIVERED'];

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  /** Cached for 5 min; invalidated on every sale / status / catalog change */
  overview(days: number): Promise<AnalyticsDto> {
    return this.cache.wrap(`analytics:overview:${days}`, 300, () => this.compute(days));
  }

  private async compute(days: number): Promise<AnalyticsDto> {
    const to = new Date();
    const from = new Date(to);
    from.setUTCHours(0, 0, 0, 0);
    from.setUTCDate(from.getUTCDate() - (days - 1));

    const sold = { status: { in: SOLD }, paidAt: { gte: from } };

    const [revenueByDay, totals, items, topProducts, lowStock, statusBreakdown, newCustomers, checkouts] = await Promise.all([
      // generate_series fills days without sales with zeros → continuous chart
      this.prisma.$queryRaw<{ date: Date; revenue: bigint; orders: bigint }[]>`
        SELECT d::date AS date,
               COALESCE(SUM(o."orderTotal"), 0)::bigint AS revenue,
               COUNT(o.id)::bigint AS orders
        FROM generate_series(${from}::date, ${to}::date, interval '1 day') d
        LEFT JOIN "Order" o
          ON date_trunc('day', o."paidAt") = d
         AND o.status IN ('PAID','SHIPPED','DELIVERED')
        GROUP BY d ORDER BY d`,
      this.prisma.order.aggregate({ where: sold, _sum: { orderTotal: true }, _count: true }),
      this.prisma.orderItem.aggregate({ where: { order: sold }, _sum: { amount: true } }),
      this.prisma.$queryRaw<{ productId: string; name: string; image: string; revenue: bigint; units: bigint }[]>`
        SELECT oi."productId", MAX(oi.name) AS name, MAX(oi.image) AS image,
               SUM(oi.price * oi.amount)::bigint AS revenue, SUM(oi.amount)::bigint AS units
        FROM "OrderItem" oi JOIN "Order" o ON o.id = oi."orderId"
        WHERE o.status IN ('PAID','SHIPPED','DELIVERED') AND o."paidAt" >= ${from}
          AND oi."productId" IS NOT NULL
        GROUP BY oi."productId" ORDER BY revenue DESC LIMIT 5`,
      this.prisma.product.findMany({ where: { stock: { lte: 5 } }, select: { id: true, name: true, stock: true }, orderBy: { stock: 'asc' }, take: 8 }),
      this.prisma.order.groupBy({ by: ['status'], where: { createdAt: { gte: from } }, _count: { _all: true } }),
      this.prisma.user.count({ where: { createdAt: { gte: from } } }),
      this.prisma.order.count({ where: { createdAt: { gte: from } } }),
    ]);

    const revenue = totals._sum.orderTotal ?? 0;
    const orders = totals._count;
    return {
      range: { from: from.toISOString(), to: to.toISOString(), days },
      totals: {
        revenue,
        orders,
        itemsSold: items._sum.amount ?? 0,
        averageOrderValue: orders ? Math.round(revenue / orders) : 0,
        newCustomers,
        // share of started checkouts that ended up paid
        conversionRate: checkouts ? Number(((orders / checkouts) * 100).toFixed(1)) : 0,
      },
      revenueByDay: revenueByDay.map((r) => ({
        date: r.date.toISOString().slice(0, 10),
        revenue: Number(r.revenue),
        orders: Number(r.orders),
      })),
      topProducts: topProducts.map((p) => ({ ...p, revenue: Number(p.revenue), units: Number(p.units) })),
      lowStock,
      statusBreakdown: statusBreakdown.map((s) => ({ status: s.status, count: s._count._all })),
    };
  }
}
