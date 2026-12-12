import type { OrderStatus } from './schemas';

/** Socket.IO event names shared by API gateway and web client */
export const WsEvents = {
  StockUpdated: 'stock.updated',
  OrderStatus: 'order.status',
  SaleCreated: 'sale.created',
  ProductViewers: 'product.viewers',
  JoinProduct: 'product.join',
  LeaveProduct: 'product.leave',
} as const;

export interface StockUpdatedPayload {
  productId: string;
  stock: number;
}

export interface OrderStatusPayload {
  orderId: string;
  status: OrderStatus;
}

export interface SaleCreatedPayload {
  orderId: string;
  email: string;
  orderTotal: number;
  products: number;
  createdAt: string;
}

export interface ProductViewersPayload {
  productId: string;
  viewers: number;
}
