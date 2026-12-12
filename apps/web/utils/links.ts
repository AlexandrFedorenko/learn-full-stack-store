type NavLink = { href: string; label: string };

export const links: NavLink[] = [
  { href: '/', label: 'home' },
  { href: '/about', label: 'about' },
  { href: '/products', label: 'products' },
  { href: '/favorites', label: 'favorites' },
  { href: '/cart', label: 'cart' },
  { href: '/orders', label: 'orders' },
  { href: '/reviews', label: 'reviews' },
  { href: '/account', label: 'account' },
];

export const adminLinks: NavLink[] = [
  { href: '/admin', label: 'dashboard' },
  { href: '/admin/orders', label: 'orders' },
  { href: '/admin/products', label: 'products' },
  { href: '/admin/products/create', label: 'create product' },
  { href: '/admin/ai', label: 'AI settings' },
];
