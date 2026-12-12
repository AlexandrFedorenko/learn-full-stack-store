'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import type { CheckoutSessionDto } from '@store/shared';
import { api, API_URL, ApiError, forwardSetCookies } from '@/lib/api/server';

type State = { message: string; ok?: boolean };

const fail = (e: unknown): State => ({ message: e instanceof Error ? e.message : 'Something went wrong', ok: false });

const formJson = (fd: FormData, ...omit: string[]) =>
  JSON.stringify(Object.fromEntries([...fd.entries()].filter(([k, v]) => !omit.includes(k) && !(v instanceof File) && !k.startsWith('$'))));

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === 'string' ? v : '';
  return s.startsWith('/') && !s.startsWith('//') ? s : '/';
};

/* ---------------- auth ---------------- */

async function authRequest(path: 'login' | 'register', fd: FormData): Promise<State> {
  const res = await fetch(`${API_URL}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: formJson(fd, 'next'),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = body.errors?.map((e: { message: string }) => e.message).join(', ') ?? body.message ?? 'Request failed';
    return { message, ok: false };
  }
  await forwardSetCookies(res);
  redirect(safeNext(fd.get('next')));
}

export const loginAction = async (_: State, fd: FormData) => authRequest('login', fd);
export const registerAction = async (_: State, fd: FormData) => authRequest('register', fd);

export const logoutAction = async () => {
  const res = await fetch(`${API_URL}/api/auth/logout`, {
    method: 'POST',
    headers: { cookie: (await cookies()).toString() },
  });
  await forwardSetCookies(res);
  const jar = await cookies();
  jar.delete('access_token');
  jar.delete('refresh_token');
  redirect('/');
};

export const revokeSessionAction = async (id: string) => {
  await api(`/auth/sessions/${id}`, { method: 'DELETE' });
  revalidatePath('/account');
};

export const updateProfileAction = async (_: State, fd: FormData): Promise<State> => {
  try {
    await api('/users/me', { method: 'PATCH', body: formJson(fd) });
    const image = fd.get('image');
    if (image instanceof File && image.size > 0) {
      const upload = new FormData();
      upload.set('image', image);
      await api('/users/me/avatar', { method: 'POST', body: upload });
    }
    revalidatePath('/', 'layout');
    return { message: 'Profile updated', ok: true };
  } catch (e) {
    return fail(e);
  }
};

/* ---------------- products (admin) ---------------- */

export const createProductAction = async (_: State, fd: FormData): Promise<State> => {
  try {
    const body = new FormData();
    for (const [k, v] of fd.entries()) if (!k.startsWith('$')) body.append(k, v);
    if (!fd.has('featured')) body.set('featured', '');
    await api('/products', { method: 'POST', body });
  } catch (e) {
    return fail(e);
  }
  redirect('/admin/products');
};

export const updateProductAction = async (_: State, fd: FormData): Promise<State> => {
  try {
    const id = fd.get('id') as string;
    const data = JSON.parse(formJson(fd, 'id'));
    data.featured = fd.get('featured') === 'on';
    await api(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath(`/admin/products/${id}/edit`);
    return { message: 'Product updated', ok: true };
  } catch (e) {
    return fail(e);
  }
};

export const updateProductImageAction = async (_: State, fd: FormData): Promise<State> => {
  try {
    const id = fd.get('id') as string;
    const body = new FormData();
    body.set('image', fd.get('image') as File);
    await api(`/products/${id}/image`, { method: 'PATCH', body });
    revalidatePath(`/admin/products/${id}/edit`);
    return { message: 'Image updated', ok: true };
  } catch (e) {
    return fail(e);
  }
};

export const deleteProductAction = async (prev: { productId: string }): Promise<State> => {
  try {
    await api(`/products/${prev.productId}`, { method: 'DELETE' });
    revalidatePath('/admin/products');
    return { message: 'Product removed', ok: true };
  } catch (e) {
    return fail(e);
  }
};

/* ---------------- favorites ---------------- */

export const toggleFavoriteAction = async (prev: { productId: string; pathname: string }): Promise<State> => {
  try {
    const { favorited } = await api<{ favorited: boolean }>(`/favorites/${prev.productId}/toggle`, { method: 'POST' });
    revalidatePath(prev.pathname);
    return { message: favorited ? 'Added to favorites' : 'Removed from favorites', ok: true };
  } catch (e) {
    return fail(e);
  }
};

/* ---------------- reviews ---------------- */

export const createReviewAction = async (_: State, fd: FormData): Promise<State> => {
  try {
    await api('/reviews', { method: 'POST', body: formJson(fd) });
    revalidatePath(`/products/${fd.get('productId')}`);
    return { message: 'Review submitted – the AI summary will refresh in a few seconds', ok: true };
  } catch (e) {
    return fail(e);
  }
};

export const deleteReviewAction = async (prev: { reviewId: string }): Promise<State> => {
  try {
    await api(`/reviews/${prev.reviewId}`, { method: 'DELETE' });
    revalidatePath('/reviews');
    return { message: 'Review deleted', ok: true };
  } catch (e) {
    return fail(e);
  }
};

/* ---------------- cart ---------------- */

export const addToCartAction = async (_: State, fd: FormData): Promise<State> => {
  try {
    await api('/cart/items', { method: 'POST', body: formJson(fd) });
  } catch (e) {
    return fail(e);
  }
  redirect('/cart');
};

export const removeCartItemAction = async (_: State, fd: FormData): Promise<State> => {
  try {
    await api(`/cart/items/${fd.get('id')}`, { method: 'DELETE' });
    revalidatePath('/cart');
    return { message: 'Item removed from cart', ok: true };
  } catch (e) {
    return fail(e);
  }
};

export const updateCartItemAction = async ({ amount, cartItemId }: { amount: number; cartItemId: string }): Promise<State> => {
  try {
    await api(`/cart/items/${cartItemId}`, { method: 'PATCH', body: JSON.stringify({ amount }) });
    revalidatePath('/cart');
    return { message: 'Cart updated', ok: true };
  } catch (e) {
    return fail(e);
  }
};

/* ---------------- checkout / orders ---------------- */

export const checkoutAction = async (): Promise<{ session?: CheckoutSessionDto; error?: string }> => {
  try {
    return { session: await api<CheckoutSessionDto>('/orders/checkout', { method: 'POST' }) };
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Checkout failed' };
  }
};

export const confirmMockPaymentAction = async (orderId: string): Promise<{ error?: string }> => {
  try {
    await api(`/payments/mock/${orderId}/confirm`, { method: 'POST' });
    revalidatePath('/orders');
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Payment failed' };
  }
};

export const updateOrderStatusAction = async (orderId: string, status: 'SHIPPED' | 'DELIVERED' | 'CANCELLED'): Promise<State> => {
  try {
    await api(`/admin/orders/${orderId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    revalidatePath('/admin/orders');
    return { message: `Order marked as ${status.toLowerCase()}`, ok: true };
  } catch (e) {
    return fail(e);
  }
};

export const reindexAiAction = async (): Promise<State> => {
  try {
    const { queued } = await api<{ queued: number }>('/ai/reindex', { method: 'POST' });
    return { message: `Queued ${queued} products for re-embedding`, ok: true };
  } catch (e) {
    return fail(e);
  }
};
