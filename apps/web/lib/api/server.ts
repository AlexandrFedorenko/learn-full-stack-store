import 'server-only';
import { cookies } from 'next/headers';

export const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const b = body as { message?: unknown; errors?: { message: string }[] };
    if (Array.isArray(b.errors) && b.errors.length) return b.errors.map((e) => e.message).join(', ');
    if (typeof b.message === 'string') return b.message;
    if (Array.isArray(b.message)) return b.message.join(', ');
  }
  return `Request failed (${status})`;
}

/**
 * Server-side fetch to the NestJS API that forwards the user's auth cookies.
 * Used by Server Components and Server Actions.
 */
export async function api<T>(path: string, init: RequestInit & { raw?: boolean } = {}): Promise<T> {
  const cookieHeader = (await cookies()).toString();
  const headers = new Headers(init.headers);
  if (cookieHeader) headers.set('cookie', cookieHeader);
  if (init.body && !(init.body instanceof FormData) && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers, cache: 'no-store' });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, errorMessage(body, res.status));
  }
  const text = await res.text();
  // Nest sends an empty body for `null` / 204
  return (text ? JSON.parse(text) : null) as T;
}

/** Same as `api`, but resolves to null on 401/404 instead of throwing */
export async function apiOrNull<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    return await api<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 404)) return null;
    throw e;
  }
}

/** Copies Set-Cookie headers from an API response into the Next.js response */
export async function forwardSetCookies(res: Response) {
  const jar = await cookies();
  for (const raw of res.headers.getSetCookie()) {
    const [pair, ...attrs] = raw.split(';').map((s) => s.trim());
    const eq = pair.indexOf('=');
    const name = pair.slice(0, eq);
    const value = decodeURIComponent(pair.slice(eq + 1));
    const opts: Record<string, unknown> = { httpOnly: false, path: '/' };
    for (const a of attrs) {
      const [k, v] = a.split('=');
      const key = k.toLowerCase();
      if (key === 'httponly') opts.httpOnly = true;
      else if (key === 'secure') opts.secure = true;
      else if (key === 'path') opts.path = v;
      else if (key === 'expires') opts.expires = new Date(v);
      else if (key === 'max-age') opts.maxAge = Number(v);
      else if (key === 'samesite') opts.sameSite = v.toLowerCase();
    }
    if (opts.expires && (opts.expires as Date).getTime() <= Date.now()) jar.delete(name);
    else jar.set(name, value, opts);
  }
}
