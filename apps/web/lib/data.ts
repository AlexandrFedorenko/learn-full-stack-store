import 'server-only';
import type {
  AnalyticsDto,
  CartDto,
  FavoriteDto,
  OrderDto,
  Paginated,
  ProductDto,
  RatingDto,
  ReviewDto,
  ReviewSummaryDto,
} from '@store/shared';
import { api, apiOrNull } from './api/server';

export const fetchFeaturedProducts = () => api<Paginated<ProductDto>>('/products?featured=true&limit=6').then((r) => r.items);

export const fetchProducts = (search: string, mode: 'text' | 'semantic') => {
  const qs = new URLSearchParams({ limit: '60', mode, ...(search && { search }) });
  return api<Paginated<ProductDto> & { mode: 'text' | 'semantic' }>(`/products?${qs}`);
};

export const fetchProduct = (id: string) => apiOrNull<ProductDto>(`/products/${id}`);
export const fetchSimilarProducts = (id: string) => api<ProductDto[]>(`/products/${id}/similar`);
export const fetchProductRating = (id: string) => api<RatingDto>(`/products/${id}/rating`);
export const fetchProductReviews = (id: string) => api<ReviewDto[]>(`/products/${id}/reviews`);
export const fetchReviewSummary = (id: string) => api<ReviewSummaryDto>(`/products/${id}/review-summary`);
export const fetchMyReviewForProduct = (id: string) => apiOrNull<ReviewDto>(`/products/${id}/reviews/mine`);
export const fetchMyReviews = () => api<ReviewDto[]>('/reviews/mine');

export const fetchFavoriteIds = () => apiOrNull<string[]>('/favorites/ids').then((r) => new Set(r ?? []));
export const fetchFavorites = () => api<FavoriteDto[]>('/favorites');

export const fetchCart = () => api<CartDto>('/cart');
export const fetchCartCount = () => apiOrNull<{ count: number }>('/cart/count').then((r) => r?.count ?? 0);

export const fetchMyOrders = () => api<OrderDto[]>('/orders');
export const fetchMyOrder = (id: string) => apiOrNull<OrderDto>(`/orders/${id}`);

export type SessionInfo = { id: string; userAgent: string | null; ip: string | null; createdAt: string; expiresAt: string; current: boolean };
export const fetchSessions = () => api<SessionInfo[]>('/auth/sessions');

/* admin */
export const fetchAdminProducts = () => api<Paginated<ProductDto>>('/products?limit=100').then((r) => r.items);
export const fetchAdminOrders = (status?: string) => api<OrderDto[]>(`/admin/orders${status ? `?status=${status}` : ''}`);
export const fetchAnalytics = (days: number) => api<AnalyticsDto>(`/admin/analytics?days=${days}`);

export type AiStatus = {
  chat: { provider: string; model?: string; ok?: boolean; latencyMs?: number; error?: string };
  embeddings: { provider: string; model?: string; ok?: boolean; latencyMs?: number; error?: string; indexed?: number; total?: number };
};
export const fetchAiStatus = () => api<AiStatus>('/ai/status');
