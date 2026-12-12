import type { CartDto, OrderDto, ProductDto, ReviewDto } from '@store/shared';
import type { Prisma } from '../generated/prisma/client';

/** Columns we expose (never the raw embedding) */
export const productSelect = {
  id: true,
  name: true,
  company: true,
  description: true,
  featured: true,
  image: true,
  price: true,
  stock: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProductSelect;

type ProductRow = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

export const toProductDto = (p: ProductRow): ProductDto => ({
  ...p,
  createdAt: new Date(p.createdAt).toISOString(),
  updatedAt: new Date(p.updatedAt).toISOString(),
});

export const reviewInclude = {
  user: { select: { id: true, name: true, avatarUrl: true } },
} satisfies Prisma.ReviewInclude;

export const toReviewDto = (
  r: Prisma.ReviewGetPayload<{ include: typeof reviewInclude }> & { product?: { name: string; image: string } },
): ReviewDto => ({
  id: r.id,
  rating: r.rating,
  comment: r.comment,
  productId: r.productId,
  createdAt: r.createdAt.toISOString(),
  author: r.user,
  ...(r.product ? { product: r.product } : {}),
});

export const orderInclude = { items: true } satisfies Prisma.OrderInclude;

export const toOrderDto = (o: Prisma.OrderGetPayload<{ include: typeof orderInclude }>): OrderDto => ({
  id: o.id,
  status: o.status,
  products: o.products,
  orderTotal: o.orderTotal,
  tax: o.tax,
  shipping: o.shipping,
  email: o.email,
  createdAt: o.createdAt.toISOString(),
  paidAt: o.paidAt?.toISOString() ?? null,
  expiresAt: o.expiresAt?.toISOString() ?? null,
  items: o.items.map((i) => ({
    id: i.id,
    productId: i.productId,
    name: i.name,
    image: i.image,
    price: i.price,
    amount: i.amount,
  })),
});

export type { CartDto };
