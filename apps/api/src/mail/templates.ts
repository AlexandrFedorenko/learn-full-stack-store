const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const layout = (title: string, body: string, webUrl: string) => `<!doctype html>
<html><body style="margin:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#18181b">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
    <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;padding:32px">
      <tr><td style="font-size:22px;font-weight:bold;color:#2563eb;padding-bottom:16px">Next Store</td></tr>
      <tr><td style="font-size:18px;font-weight:bold;padding-bottom:12px">${esc(title)}</td></tr>
      <tr><td style="font-size:14px;line-height:1.6">${body}</td></tr>
      <tr><td style="padding-top:24px;font-size:12px;color:#71717a">
        <a href="${webUrl}" style="color:#2563eb">Visit store</a>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

interface Line {
  name: string;
  price: number;
  amount: number;
}

const table = (lines: Line[]) =>
  `<table width="100%" cellpadding="6" style="border-collapse:collapse;margin:12px 0">${lines
    .map(
      (l) =>
        `<tr style="border-bottom:1px solid #e4e4e7"><td>${esc(l.name)}</td><td align="center">× ${l.amount}</td><td align="right">$${l.price * l.amount}</td></tr>`,
    )
    .join('')}</table>`;

export const templates = {
  welcome: (name: string, webUrl: string) => ({
    subject: 'Welcome to Next Store 👋',
    html: layout(`Hi ${name}!`, `<p>Your account is ready. Happy shopping!</p>`, webUrl),
  }),

  orderConfirmation: (o: { id: string; items: Line[]; tax: number; shipping: number; orderTotal: number }, webUrl: string) => ({
    subject: `Order confirmed #${o.id.slice(0, 8)}`,
    html: layout(
      'Thanks for your order!',
      `<p>We received your payment. Here is what you bought:</p>${table(o.items)}
       <p>Tax: $${o.tax}<br/>Shipping: $${o.shipping}<br/><b>Total: $${o.orderTotal}</b></p>
       <p><a href="${webUrl}/orders" style="color:#2563eb">Track your order</a></p>`,
      webUrl,
    ),
  }),

  orderShipped: (o: { id: string }, webUrl: string) => ({
    subject: `Your order #${o.id.slice(0, 8)} is on its way 🚚`,
    html: layout('Shipped!', `<p>Your order has been shipped.</p><p><a href="${webUrl}/orders" style="color:#2563eb">View order</a></p>`, webUrl),
  }),

  cartReminder: (name: string, items: Line[], webUrl: string) => ({
    subject: 'You left something in your cart 🛒',
    html: layout(
      `${name}, your cart misses you`,
      `<p>These items are still waiting for you:</p>${table(items)}
       <p><a href="${webUrl}/cart" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Return to cart</a></p>`,
      webUrl,
    ),
  }),
};
