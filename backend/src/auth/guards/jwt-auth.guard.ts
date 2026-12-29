import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import { SafeUser, UserRole } from '../../users/user.entity';
import { UsersService } from '../../users/users.service';
import {
  ACCESS_TOKEN_COOKIE,
  getBaseCookieOptions,
  SERVER_BOOT_ID,
} from '../auth-session';

export interface JwtPayload {
  sub: string;
  role: UserRole;
  rememberMe?: boolean;
  bootId?: string;
  sv?: number;
}

export interface AuthenticatedRequest extends Request {
  user: SafeUser;
}

/**
 * Guard that authenticates incoming requests by reading the JWT
 * from the httpOnly "access_token" cookie.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const response = http.getResponse<Response>();
    const token = request.cookies?.[ACCESS_TOKEN_COOKIE];

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      if (!payload.rememberMe && payload.bootId !== SERVER_BOOT_ID) {
        this.clearStaleCookie(response);
        throw new UnauthorizedException('Session expired after server restart');
      }

      const user = await this.usersService.findById(payload.sub);

      if (!user || user.isBlocked) {
        this.clearStaleCookie(response);
        throw new UnauthorizedException('User account is inactive or unavailable');
      }

      if (
        (payload.sv ?? 1) !== (user.sessionVersion ?? 1)
      ) {
        this.clearStaleCookie(response);
        throw new UnauthorizedException('Session was signed out by an administrator');
      }

      // Attach safe user object (no passwordHash) to the request for controllers/guards.
      this.usersService.touchLastSeen?.(user.id, user.lastSeen);
      request.user = this.usersService.toSafeUser(user);
      return true;
    } catch {
      this.clearStaleCookie(response);
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }

  private clearStaleCookie(response: Response | undefined): void {
    if (!response || typeof response.clearCookie !== 'function') {
      return;
    }
    const isProduction =
      (this.configService?.get<string>('NODE_ENV') ?? process.env.NODE_ENV) ===
      'production';
    response.clearCookie(
      ACCESS_TOKEN_COOKIE,
      getBaseCookieOptions(isProduction),
    );
  }
}
