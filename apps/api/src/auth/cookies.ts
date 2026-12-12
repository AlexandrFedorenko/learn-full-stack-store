import type { CookieOptions, Response } from 'express';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

export function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; accessExpiresAt: Date; refreshToken: string; refreshExpiresAt: Date },
  secure: boolean,
) {
  const base: CookieOptions = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
  res.cookie(ACCESS_COOKIE, tokens.accessToken, { ...base, expires: tokens.accessExpiresAt });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, { ...base, expires: tokens.refreshExpiresAt });
}

export function clearAuthCookies(res: Response, secure: boolean) {
  const base: CookieOptions = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
  res.clearCookie(ACCESS_COOKIE, base);
  res.clearCookie(REFRESH_COOKIE, base);
}
