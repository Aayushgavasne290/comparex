import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Optional,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import { ActivityService } from '../activity/activity.service';
import {
  extractRequestMeta,
  tryExtractUserId,
} from '../activity/request-meta';
import { getBaseCookieOptions } from '../auth/auth-session';
import { SafeUser } from '../users/user.entity';
import { UsersService } from '../users/users.service';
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
    @Optional() private readonly jwtService?: JwtService,
    @Optional() private readonly usersService?: UsersService,
    @Optional() private readonly activityService?: ActivityService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: AdminLoginDto,
    @Req() req: Request,
  ): Promise<AdminLoginChallengeResponse> {
    return this.adminAuthService.startLogin(dto, extractRequestMeta(req));
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  async resendOtp(
    @Body() dto: AdminResendOtpDto,
    @Req() req: Request,
  ): Promise<AdminLoginChallengeResponse> {
    return this.adminAuthService.resendOtp(
      dto.challengeToken,
      extractRequestMeta(req),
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
      extractRequestMeta(req),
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
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ message: string }> {
    const adminId = await tryExtractUserId(
      req,
      this.jwtService,
      ADMIN_ACCESS_TOKEN_COOKIE,
    );
    const adminUser =
      adminId && this.usersService
        ? await this.usersService.findById(adminId)
        : null;
    const meta = extractRequestMeta(req);

    if (adminUser || adminId) {
      await this.activityService?.recordLogout({
        userId: adminUser?.id ?? adminId,
        email: adminUser?.email ?? null,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
    }

    res.clearCookie(
      ADMIN_ACCESS_TOKEN_COOKIE,
      getBaseCookieOptions(this.isProduction()),
    );
    return { message: 'Admin signed out.' };
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }
}
