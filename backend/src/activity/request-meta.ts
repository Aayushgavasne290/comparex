import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth-session';

export interface RequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
}

export function extractClientIp(req?: Request): string | null {
  if (!req) return null;
  const forwarded = req.headers?.['x-forwarded-for'];
  const raw = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : req.ip;
  return raw ? raw.trim().slice(0, 64) : null;
}

export function extractUserAgent(req?: Request): string | null {
  if (!req) return null;
  const ua = req.headers?.['user-agent'];
  return typeof ua === 'string' ? ua.slice(0, 300) : null;
}

export function extractRequestMeta(req?: Request): RequestMeta {
  return {
    ipAddress: extractClientIp(req),
    userAgent: extractUserAgent(req),
  };
}

export async function tryExtractUserId(
  req: Request | undefined,
  jwtService?: JwtService,
  cookieName: string = ACCESS_TOKEN_COOKIE,
): Promise<string | null> {
  if (!req || !jwtService) return null;
  const token = req.cookies?.[cookieName];
  if (!token || typeof token !== 'string') return null;
  try {
    const payload = await jwtService.verifyAsync<{ sub?: string }>(token);
    return typeof payload?.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}
