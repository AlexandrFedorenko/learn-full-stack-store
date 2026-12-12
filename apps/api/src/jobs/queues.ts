export const Queues = {
  Orders: 'orders',
  Mail: 'mail',
  Ai: 'ai',
  Maintenance: 'maintenance',
} as const;

export const Jobs = {
  ExpireOrder: 'expire-order',
  OrderConfirmation: 'order-confirmation',
  OrderShipped: 'order-shipped',
  CartReminder: 'cart-reminder',
  Welcome: 'welcome',
  EmbedProduct: 'embed-product',
  SummarizeReviews: 'summarize-reviews',
  FindAbandonedCarts: 'find-abandoned-carts',
} as const;
