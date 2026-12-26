import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { getBaseCookieOptions } from '../auth/auth-session';
import { SafeUser } from '../users/user.entity';
import {
  AdminAuthService,
  AdminLoginChallengeResponse,
} from './admin-auth.service';
import {
  AdminLoginDto,
  AdminResendOtpDto,
  AdminVerifyOtpDto,
} from './dto/admin-auth.dto';
import {
  ADMIN_ACCESS_TOKEN_COOKIE,
  AdminAuthenticatedRequest,
  AdminGuard,
  getAdminCookieOptions,
} from './guards/admin.guard';

@Controller('api/admin/auth')
export class AdminAuthController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: AdminLoginDto,
    @Req() req: Request,
  ): Promise<AdminLoginChallengeResponse> {
    return this.adminAuthService.startLogin(dto, this.extractIp(req));
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  async resendOtp(
    @Body() dto: AdminResendOtpDto,
    @Req() req: Request,
  ): Promise<AdminLoginChallengeResponse> {
    return this.adminAuthService.resendOtp(
      dto.challengeToken,
      this.extractIp(req),
    );
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() dto: AdminVerifyOtpDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ admin: SafeUser }> {
    const { admin, accessToken } = await this.adminAuthService.verifyOtp(
      dto,
      this.extractIp(req),
    );
    res.cookie(
      ADMIN_ACCESS_TOKEN_COOKIE,
      accessToken,
      getAdminCookieOptions(this.isProduction()),
    );
    return { admin };
  }

  @Get('me')
  @UseGuards(AdminGuard)
  me(@Req() req: AdminAuthenticatedRequest): { admin: SafeUser } {
    return { admin: req.user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response): { message: string } {
    res.clearCookie(
      ADMIN_ACCESS_TOKEN_COOKIE,
      getBaseCookieOptions(this.isProduction()),
    );
    return { message: 'Admin signed out.' };
  }

  private extractIp(req: Request): string | null {
    const forwarded = req.headers['x-forwarded-for'];
    const raw = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
        ? forwarded.split(',')[0]
        : req.ip;
    return raw ? raw.trim().slice(0, 64) : null;
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }
}
