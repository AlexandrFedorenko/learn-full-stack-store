import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import type { CheckoutSessionDto, OrderStatus } from '@store/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CacheService } from '../redis/redis.module';
import { calculateTotals } from '../cart/pricing';
import { orderInclude, toOrderDto } from '../common/mappers';
import { Jobs, Queues } from '../jobs/queues';
import { PAYMENT_PROVIDER, PaymentProvider } from '../payments/providers/payment-provider';
import type { Prisma } from '../generated/prisma/client';

type Tx = Prisma.TransactionClient;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly realtime: RealtimeGateway,
    private readonly cache: CacheService,
    @Inject(PAYMENT_PROVIDER) private readonly payments: PaymentProvider,
    @InjectQueue(Queues.Orders) private readonly ordersQueue: Queue,
    @InjectQueue(Queues.Mail) private readonly mailQueue: Queue,
  ) {}

  /**
   * Turns the cart into a PENDING order and *reserves* stock atomically.
   * `UPDATE ... WHERE stock >= qty` makes overselling impossible even under
   * concurrent checkouts. A delayed job releases the reservation if unpaid.
   */
  async checkout(userId: string, email: string): Promise<CheckoutSessionDto> {
    const minutes = this.config.get('ORDER_RESERVATION_MINUTES');
    const expiresAt = new Date(Date.now() + minutes * 60_000);

    const { order, released } = await this.prisma.$transaction(async (tx) => {
      // Re-checkout releases the previous unpaid reservation first
      const stale = await tx.order.findMany({ where: { userId, status: 'PENDING' }, select: { id: true } });
      const released: { productId: string; stock: number }[] = [];
      for (const o of stale) released.push(...(await this.releaseOrder(tx, o.id, 'CANCELLED')));

      const cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: { include: { product: true }, orderBy: { createdAt: 'asc' } } },
      });
      if (!cart?.items.length) throw new BadRequestException('Your cart is empty');

      for (const item of cart.items) {
        const { count } = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.amount } },
          data: { stock: { decrement: item.amount } },
        });
        if (count === 0) {
          throw new ConflictException(`Only ${item.product.stock} of "${item.product.name}" left in stock`);
        }
      }

      const totals = calculateTotals(cart.items.map((i) => ({ price: i.product.price, amount: i.amount })));
      const order = await tx.order.create({
        data: {
          userId,
          email,
          status: 'PENDING',
          products: totals.numItemsInCart,
          cartTotal: totals.cartTotal,
          tax: totals.tax,
          shipping: totals.shipping,
          orderTotal: totals.orderTotal,
          expiresAt,
          paymentProvider: this.payments.name,
          items: {
            create: cart.items.map((i) => ({
              productId: i.productId,
              name: i.product.name,
              image: i.product.image,
              price: i.product.price,
              amount: i.amount,
            })),
          },
        },
        include: orderInclude,
      });
      return { order, released };
    });

    await this.emitStock([...released.map((r) => r.productId), ...order.items.map((i) => i.productId!)]);
    await this.ordersQueue.add(
      Jobs.ExpireOrder,
      { orderId: order.id },
      { delay: minutes * 60_000, jobId: `expire-${order.id}`, removeOnComplete: true, removeOnFail: 100 },
    );

    const session = await this.payments.createSession({
      orderId: order.id,
      email,
      lines: order.items.map((i) => ({ name: i.name, image: i.image, price: i.price, amount: i.amount })),
      tax: order.tax,
      shipping: order.shipping,
      expiresAt,
    });
    await this.prisma.order.update({ where: { id: order.id }, data: { paymentSessionId: session.sessionId } });

    return {
      orderId: order.id,
      provider: this.payments.name,
      clientSecret: session.clientSecret,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /** Idempotent: safe to call from webhook + return page + retries */
  async markPaid(orderId: string) {
    const { count } = await this.prisma.order.updateMany({
      where: { id: orderId, status: 'PENDING' },
      data: { status: 'PAID', paidAt: new Date(), expiresAt: null },
    });
    if (count === 0) {
      const o = await this.prisma.order.findUnique({ where: { id: orderId } });
      if (o?.status === 'EXPIRED' || o?.status === 'CANCELLED') {
        this.logger.error(`Payment received for ${o.status} order ${orderId} – needs manual refund`);
      }
      return false;
    }
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    await this.prisma.cartItem.deleteMany({ where: { cart: { userId: order.userId } } });
    await this.ordersQueue.remove(`expire-${orderId}`).catch(() => undefined);
    await this.cache.invalidatePrefix('analytics:');

    this.realtime.orderStatus(order.userId, { orderId, status: 'PAID' });
    this.realtime.saleCreated({
      orderId,
      email: order.email,
      orderTotal: order.orderTotal,
      products: order.products,
      createdAt: order.createdAt.toISOString(),
    });
    await this.mailQueue.add(Jobs.OrderConfirmation, { orderId }, { attempts: 3, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: 100 });
    return true;
  }

  /** Called by the delayed BullMQ job */
  async expire(orderId: string) {
    const released = await this.prisma.$transaction((tx) => this.releaseOrder(tx, orderId, 'EXPIRED'));
    if (!released.length) return false;
    await this.emitStock(released.map((r) => r.productId));
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (order) this.realtime.orderStatus(order.userId, { orderId, status: 'EXPIRED' });
    this.logger.log(`Order ${orderId} expired, stock released`);
    return true;
  }

  /** Flips a PENDING (or PAID when cancelling) order and returns stock. Returns touched products. */
  private async releaseOrder(tx: Tx, orderId: string, to: 'EXPIRED' | 'CANCELLED', from: OrderStatus[] = ['PENDING']) {
    const { count } = await tx.order.updateMany({ where: { id: orderId, status: { in: from } }, data: { status: to } });
    if (!count) return [];
    const items = await tx.orderItem.findMany({ where: { orderId, productId: { not: null } } });
    const out: { productId: string; stock: number }[] = [];
    for (const i of items) {
      const p = await tx.product.update({ where: { id: i.productId! }, data: { stock: { increment: i.amount } } });
      out.push({ productId: p.id, stock: p.stock });
    }
    return out;
  }

  private async emitStock(productIds: string[]) {
    const ids = [...new Set(productIds.filter(Boolean))];
    if (!ids.length) return;
    const rows = await this.prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, stock: true } });
    rows.forEach((r) => this.realtime.stockUpdated({ productId: r.id, stock: r.stock }));
  }

  /* ---------- queries ---------- */

  async listMine(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId, status: { notIn: ['PENDING', 'CANCELLED', 'EXPIRED'] } },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toOrderDto);
  }

  async getMine(userId: string, id: string) {
    const order = await this.prisma.order.findFirst({ where: { id, userId }, include: orderInclude });
    if (!order) throw new NotFoundException('Order not found');
    return toOrderDto(order);
  }

  async listAll(status?: OrderStatus) {
    const orders = await this.prisma.order.findMany({
      where: status ? { status } : { status: { notIn: ['PENDING', 'EXPIRED', 'CANCELLED'] } },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return orders.map(toOrderDto);
  }

  async setStatus(id: string, status: 'SHIPPED' | 'DELIVERED' | 'CANCELLED') {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    const allowed: Record<string, OrderStatus[]> = {
      SHIPPED: ['PAID'],
      DELIVERED: ['SHIPPED'],
      CANCELLED: ['PAID', 'SHIPPED'],
    };
    if (!allowed[status].includes(order.status)) {
      throw new BadRequestException(`Cannot change status from ${order.status} to ${status}`);
    }
    if (status === 'CANCELLED') {
      const released = await this.prisma.$transaction((tx) => this.releaseOrder(tx, id, 'CANCELLED', allowed.CANCELLED));
      await this.emitStock(released.map((r) => r.productId));
    } else {
      await this.prisma.order.update({ where: { id }, data: { status } });
    }
    await this.cache.invalidatePrefix('analytics:');
    this.realtime.orderStatus(order.userId, { orderId: id, status });
    if (status === 'SHIPPED') await this.mailQueue.add(Jobs.OrderShipped, { orderId: id }, { attempts: 3, removeOnComplete: 100 });
    return this.prisma.order.findUniqueOrThrow({ where: { id }, include: orderInclude }).then(toOrderDto);
  }
}
