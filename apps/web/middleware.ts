import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
const secret = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET);

const PUBLIC = [/^\/$/, /^\/products(\/.*)?$/, /^\/about$/, /^\/login$/, /^\/register$/];
const ADMIN = /^\/admin(\/.*)?$/;

async function readRole(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { issuer: 'next-store' });
    return (payload.role as string) ?? null;
  } catch {
    return null;
  }
}

/**
 * 1. Access token expired but refresh token present → rotate tokens via the API,
 *    put the new cookies both on the response (browser) and on the forwarded
 *    request (so Server Components in *this* render already see them).
 * 2. Guard private and admin routes.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  let role = await readRole(req.cookies.get('access_token')?.value);
  const refresh = req.cookies.get('refresh_token')?.value;
  let setCookies: string[] = [];

  if (!role && refresh) {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { cookie: `refresh_token=${refresh}`, 'user-agent': req.headers.get('user-agent') ?? '' },
    }).catch(() => null);
    setCookies = res?.headers.getSetCookie() ?? [];
    if (res?.ok) role = ((await res.json()) as { role: string }).role;
  }

  const isPublic = PUBLIC.some((r) => r.test(pathname));
  let response: NextResponse;

  if (!role && !isPublic) {
    const url = new URL('/login', req.url);
    url.searchParams.set('next', pathname + search);
    response = NextResponse.redirect(url);
  } else if (ADMIN.test(pathname) && role !== 'ADMIN') {
    response = NextResponse.redirect(new URL('/', req.url));
  } else if (setCookies.length) {
    // rewrite the Cookie header for downstream rendering
    const fresh = new Map(req.cookies.getAll().map((c) => [c.name, c.value]));
    for (const c of setCookies) {
      const [pair, ...attrs] = c.split(';');
      const [name, ...v] = pair.split('=');
      const expired = attrs.some((a) => /expires=/i.test(a) && new Date(a.split('=')[1]).getTime() <= Date.now());
      if (expired) fresh.delete(name.trim());
      else fresh.set(name.trim(), v.join('='));
    }
    const headers = new Headers(req.headers);
    headers.set('cookie', [...fresh].map(([k, v]) => `${k}=${v}`).join('; '));
    response = NextResponse.next({ request: { headers } });
  } else {
    response = NextResponse.next();
  }

  for (const c of setCookies) response.headers.append('set-cookie', c);
  return response;
}

export const config = {
  // pages only: skip API proxy, Next internals and static files
  matcher: ['/((?!api|uploads|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)'],
};
