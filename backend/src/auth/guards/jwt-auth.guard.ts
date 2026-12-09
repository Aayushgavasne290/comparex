import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { SafeUser, UserRole } from '../../users/user.entity';
import { UsersService } from '../../users/users.service';

export interface JwtPayload {
  sub: string;
  role: UserRole;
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
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.cookies?.access_token;

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const user = await this.usersService.findById(payload.sub);

      if (!user) {
        throw new UnauthorizedException('User account no longer exists');
      }

      // Attach safe user object (no passwordHash) to the request for controllers/guards.
      request.user = this.usersService.toSafeUser(user);
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }
}
