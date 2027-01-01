import * as crypto from 'crypto';
import { CookieOptions } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const SERVER_BOOT_ID = crypto.randomUUID();
export const THIRTY_DAYS_IN_MS = 30 * 24 * 60 * 60 * 1000;
export const THIRTY_DAYS_JWT_EXPIRY = '30d';

/**
 * Base cookie options shared when setting, validating, or clearing the auth cookie.
 */
export function getBaseCookieOptions(isProduction: boolean): CookieOptions {
  const sameSiteOverride = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  const sameSite: CookieOptions['sameSite'] = isProduction
    ? sameSiteOverride === 'lax'
      ? 'lax'
      : 'none'
    : 'lax';

  return {
    httpOnly: true,
    sameSite,
    secure: isProduction,
    path: '/',
  };
}

/**
 * Returns persistent 30-day cookie options when rememberMe is enabled,
 * or a browser session cookie (no maxAge) otherwise.
 */
export function getAuthCookieOptions(
  isProduction: boolean,
  rememberMe: boolean,
): CookieOptions {
  const base = getBaseCookieOptions(isProduction);
  if (rememberMe) {
    return {
      ...base,
      maxAge: THIRTY_DAYS_IN_MS,
    };
  }
  return base;
}
