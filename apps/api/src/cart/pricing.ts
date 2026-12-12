export const TAX_RATE = 0.1;
export const FLAT_SHIPPING = 5;

export interface PricedLine {
  price: number;
  amount: number;
}

/** Pure pricing function – single source of truth for cart and order totals */
export function calculateTotals(lines: PricedLine[], taxRate = TAX_RATE, shippingFee = FLAT_SHIPPING) {
  const numItemsInCart = lines.reduce((n, l) => n + l.amount, 0);
  const cartTotal = lines.reduce((sum, l) => sum + l.price * l.amount, 0);
  const tax = Math.round(cartTotal * taxRate);
  const shipping = cartTotal > 0 ? shippingFee : 0;
  return { numItemsInCart, cartTotal, tax, shipping, orderTotal: cartTotal + tax + shipping };
}
