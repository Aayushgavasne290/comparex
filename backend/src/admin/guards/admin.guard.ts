import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import {
  getBaseCookieOptions,
  SERVER_BOOT_ID,
} from '../../auth/auth-session';
import { SafeUser, UserRole } from '../../users/user.entity';
import { UsersService } from '../../users/users.service';

export const ADMIN_ACCESS_TOKEN_COOKIE = 'admin_access_token';
export const ADMIN_IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const ADMIN_IDLE_JWT_EXPIRY = '30m';

export interface AdminJwtPayload {
  sub: string;
  sessionType: 'ADMIN';
  bootId: string;
  sv?: number;
}

export interface AdminAuthenticatedRequest extends Request {
  user: SafeUser;
}

export function getAdminCookieOptions(isProduction: boolean) {
  return {
    ...getBaseCookieOptions(isProduction),
    maxAge: ADMIN_IDLE_TIMEOUT_MS,
  };
}

/**
 * Guard applied to every /api/admin/* route (except admin login endpoints).
 * Verifies the httpOnly admin session cookie, reloads the user from PostgreSQL
 * to confirm role === ADMIN and !isBlocked, refreshes the 30-min idle cookie,
 * and returns 404 Not Found for unauthorized or non-admin callers.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<AdminAuthenticatedRequest>();
    const response = http.getResponse<Response>();
    const token = request.cookies?.[ADMIN_ACCESS_TOKEN_COOKIE];

    if (!token) {
      throw new NotFoundException('Not Found');
    }

    try {
      const payload = await this.jwtService.verifyAsync<AdminJwtPayload>(token);
      if (
        payload.sessionType !== 'ADMIN' ||
        payload.bootId !== SERVER_BOOT_ID
      ) {
        this.clearAdminCookie(response);
        throw new NotFoundException('Not Found');
      }

      const user = await this.usersService.findById(payload.sub);
      if (!user || user.isBlocked || user.role !== UserRole.ADMIN) {
        this.clearAdminCookie(response);
        throw new NotFoundException('Not Found');
      }

      if (
        (payload.sv ?? 1) !== (user.sessionVersion ?? 1)
      ) {
        this.clearAdminCookie(response);
        throw new NotFoundException('Not Found');
      }

      this.usersService.touchLastSeen?.(user.id, user.lastSeen);
      request.user = this.usersService.toSafeUser(user);

      // Slide the 30-minute idle timeout window forward on every authenticated request.
      if (response && typeof response.cookie === 'function') {
        const refreshedToken = await this.jwtService.signAsync(
          {
            sub: user.id,
            sessionType: 'ADMIN',
            bootId: SERVER_BOOT_ID,
            sv: user.sessionVersion ?? 1,
          } satisfies AdminJwtPayload,
          { expiresIn: ADMIN_IDLE_JWT_EXPIRY },
        );
        response.cookie(
          ADMIN_ACCESS_TOKEN_COOKIE,
          refreshedToken,
          getAdminCookieOptions(this.isProduction()),
        );
      }

      return true;
    } catch {
      this.clearAdminCookie(response);
      throw new NotFoundException('Not Found');
    }
  }

  private isProduction(): boolean {
    return (
      (this.configService?.get<string>('NODE_ENV') ?? process.env.NODE_ENV) ===
      'production'
    );
  }

  private clearAdminCookie(response: Response | undefined): void {
    if (!response || typeof response.clearCookie !== 'function') {
      return;
    }
    response.clearCookie(
      ADMIN_ACCESS_TOKEN_COOKIE,
      getBaseCookieOptions(this.isProduction()),
    );
  }
}
