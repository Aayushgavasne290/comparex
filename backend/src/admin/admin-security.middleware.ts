import { ForbiddenException, Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

const ALLOWED_LOCAL_ORIGINS = /^http:\/\/(localhost|127\.0\.0\.1):517\d$/;
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isAllowedOrigin(origin: string): boolean {
  const configuredOrigin = process.env.FRONTEND_ORIGIN?.trim();
  if (configuredOrigin && origin === configuredOrigin) {
    return true;
  }
  return ALLOWED_LOCAL_ORIGINS.test(origin);
}

/**
 * Adds anti-indexing / no-cache headers on all /api/admin/* responses and
 * enforces strict Origin/Referer CSRF checks on state-changing requests.
 */
@Injectable()
export class AdminSecurityMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');

    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const originHeader = req.headers.origin;
      const refererHeader = req.headers.referer;

      if (typeof originHeader === 'string' && !isAllowedOrigin(originHeader)) {
        throw new ForbiddenException('CSRF origin validation failed');
      }

      if (!originHeader && typeof refererHeader === 'string') {
        try {
          const refererOrigin = new URL(refererHeader).origin;
          if (!isAllowedOrigin(refererOrigin)) {
            throw new ForbiddenException('CSRF referer validation failed');
          }
        } catch (err) {
          if (err instanceof ForbiddenException) throw err;
          throw new ForbiddenException('CSRF referer validation failed');
        }
      }
    }

    next();
  }
}
