import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AddToCartInput, CartDto } from '@store/shared';
import { PrismaService } from '../prisma/prisma.service';
import { productSelect, toProductDto } from '../common/mappers';
import { calculateTotals } from './pricing';

const cartInclude = {
  items: { orderBy: { createdAt: 'asc' as const }, include: { product: { select: productSelect } } },
};

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreate(userId: string) {
    return this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: cartInclude,
    });
  }

  async get(userId: string): Promise<CartDto> {
    const cart = await this.getOrCreate(userId);
    const items = cart.items.map((i) => ({ id: i.id, amount: i.amount, product: toProductDto(i.product) }));
    const totals = calculateTotals(items.map((i) => ({ price: i.product.price, amount: i.amount })));
    return { id: cart.id, items, ...totals };
  }

  async count(userId: string) {
    const agg = await this.prisma.cartItem.aggregate({ where: { cart: { userId } }, _sum: { amount: true } });
    return { count: agg._sum.amount ?? 0 };
  }

  async add(userId: string, { productId, amount }: AddToCartInput) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundException('Product not found');
    const cart = await this.getOrCreate(userId);
    const existing = cart.items.find((i) => i.productId === productId);
    const next = (existing?.amount ?? 0) + amount;
    this.assertStock(product.name, product.stock, next);

    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { amount: next },
      create: { cartId: cart.id, productId, amount },
    });
    await this.touch(cart.id);
    return this.get(userId);
  }

  async update(userId: string, itemId: string, amount: number) {
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId } },
      include: { product: true },
    });
    if (!item) throw new NotFoundException('Cart item not found');
    this.assertStock(item.product.name, item.product.stock, amount);
    await this.prisma.cartItem.update({ where: { id: itemId }, data: { amount } });
    await this.touch(item.cartId);
    return this.get(userId);
  }

  async remove(userId: string, itemId: string) {
    const { count } = await this.prisma.cartItem.deleteMany({ where: { id: itemId, cart: { userId } } });
    if (!count) throw new NotFoundException('Cart item not found');
    return this.get(userId);
  }

  async clear(userId: string) {
    await this.prisma.cartItem.deleteMany({ where: { cart: { userId } } });
  }

  /** Any cart change resets the abandoned-cart reminder */
  private touch(cartId: string) {
    return this.prisma.cart.update({ where: { id: cartId }, data: { reminderSentAt: null, updatedAt: new Date() } });
  }

  private assertStock(name: string, stock: number, wanted: number) {
    if (stock <= 0) throw new BadRequestException(`"${name}" is out of stock`);
    if (wanted > stock) throw new BadRequestException(`Only ${stock} of "${name}" left in stock`);
  }
}
