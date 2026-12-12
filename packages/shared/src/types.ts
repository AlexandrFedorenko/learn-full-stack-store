import type { OrderStatus } from './schemas';

export type Role = 'USER' | 'ADMIN';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: Role;
}

export interface ProductDto {
  id: string;
  name: string;
  company: string;
  description: string;
  featured: boolean;
  image: string;
  price: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface RatingDto {
  rating: number;
  count: number;
}

export interface ReviewDto {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  productId: string;
  author: { id: string; name: string; avatarUrl: string | null };
  product?: { name: string; image: string };
}

export interface ReviewSummaryDto {
  summary: string | null;
  pros: string[];
  cons: string[];
  reviewCount: number;
  updatedAt: string | null;
}

export interface FavoriteDto {
  id: string;
  product: ProductDto;
}

export interface CartItemDto {
  id: string;
  amount: number;
  product: ProductDto;
}

export interface CartDto {
  id: string;
  items: CartItemDto[];
  numItemsInCart: number;
  cartTotal: number;
  shipping: number;
  tax: number;
  orderTotal: number;
}

export interface OrderItemDto {
  id: string;
  productId: string | null;
  name: string;
  image: string;
  price: number;
  amount: number;
}

export interface OrderDto {
  id: string;
  status: OrderStatus;
  products: number;
  orderTotal: number;
  tax: number;
  shipping: number;
  email: string;
  createdAt: string;
  paidAt: string | null;
  expiresAt: string | null;
  items: OrderItemDto[];
}

export interface CheckoutSessionDto {
  orderId: string;
  provider: 'stripe' | 'mock';
  /** Stripe embedded checkout client secret (provider = stripe) */
  clientSecret?: string;
  expiresAt: string;
}

export interface AnalyticsDto {
  range: { from: string; to: string; days: number };
  totals: {
    revenue: number;
    orders: number;
    itemsSold: number;
    averageOrderValue: number;
    newCustomers: number;
    conversionRate: number;
  };
  revenueByDay: { date: string; revenue: number; orders: number }[];
  topProducts: { productId: string; name: string; image: string; revenue: number; units: number }[];
  lowStock: { id: string; name: string; stock: number }[];
  statusBreakdown: { status: OrderStatus; count: number }[];
}
