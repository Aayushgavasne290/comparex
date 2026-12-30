import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Optional,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { CookieOptions, Request, Response } from 'express';
import { ActivityService } from '../activity/activity.service';
import {
  extractRequestMeta,
  tryExtractUserId,
} from '../activity/request-meta';
import { SafeUser } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import {
  ACCESS_TOKEN_COOKIE,
  getAuthCookieOptions,
  getBaseCookieOptions,
} from './auth-session';
import {
  AuthService,
  RequestOtpDeliveryResult,
  RequestResetOtpResult,
} from './auth.service';
import { LoginDto } from './dto/login.dto';
import {
  ConfirmVerifyAccountOtpDto,
  RequestResetOtpDto,
  RequestVerifyAccountOtpDto,
  ResetPasswordWithOtpDto,
  VerifyResetOtpDto,
} from './dto/otp.dto';
import {
  CheckDisplayNameQueryDto,
  UpdateProfileDto,
} from './dto/profile.dto';
import { CompleteRegistrationDto, RegisterDto } from './dto/register.dto';
import { AuthenticatedRequest, JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
    @Optional() private readonly jwtService?: JwtService,
    @Optional() private readonly usersService?: UsersService,
    @Optional() private readonly activityService?: ActivityService,
  ) {}

  @Post('register/request-otp')
  @HttpCode(HttpStatus.OK)
  async requestRegistrationOtp(
    @Body() registerDto: RegisterDto,
    @Req() req: Request,
  ): Promise<RequestOtpDeliveryResult> {
    return this.authService.requestRegistrationOtp(
      registerDto,
      this.extractClientIp(req),
    );
  }

  @Post('register')
  async register(
    @Body() registerDto: CompleteRegistrationDto,
    @Res({ passthrough: true }) res: Response,
    @Req() req?: Request,
  ): Promise<{ user: SafeUser }> {
    const { user, accessToken } = await this.authService.register(
      registerDto,
      extractRequestMeta(req),
    );
    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, this.getCookieOptions(false));
    return { user };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
    @Req() req?: Request,
  ): Promise<{ user: SafeUser }> {
    const rememberMe = Boolean(loginDto.rememberMe);
    const { user, accessToken } = await this.authService.login(
      loginDto,
      extractRequestMeta(req),
    );
    res.cookie(
      ACCESS_TOKEN_COOKIE,
      accessToken,
      this.getCookieOptions(rememberMe),
    );
    return { user };
  }

  @Post('password/request-otp')
  @HttpCode(HttpStatus.OK)
  async requestResetOtp(
    @Body() dto: RequestResetOtpDto,
    @Req() req: Request,
  ): Promise<RequestResetOtpResult> {
    return this.authService.requestResetOtp(dto, this.extractClientIp(req));
  }

  @Post('password/verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyResetOtp(
    @Body() dto: VerifyResetOtpDto,
  ): Promise<{ valid: boolean; message: string }> {
    return this.authService.verifyResetOtp(dto);
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body() dto: ResetPasswordWithOtpDto,
    @Req() req?: Request,
  ): Promise<{ message: string }> {
    return this.authService.resetPasswordWithOtp(dto, extractRequestMeta(req));
  }

  @Post('verify/request-otp')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async requestVerificationOtp(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RequestVerifyAccountOtpDto,
  ): Promise<RequestOtpDeliveryResult> {
    return this.authService.requestAccountVerificationOtp(
      req.user.id,
      dto,
      this.extractClientIp(req),
    );
  }

  @Post('verify/confirm')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async confirmVerificationOtp(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ConfirmVerifyAccountOtpDto,
  ): Promise<{ user: SafeUser; message: string }> {
    return this.authService.confirmAccountVerification(req.user.id, dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Res({ passthrough: true }) res: Response,
    @Req() req?: Request,
  ): Promise<{ message: string }> {
    const userId = await tryExtractUserId(req, this.jwtService);
    const user =
      userId && this.usersService
        ? await this.usersService.findById(userId)
        : null;
    const meta = extractRequestMeta(req);

    if (user || userId) {
      await this.activityService?.recordLogout({
        userId: user?.id ?? userId,
        email: user?.email ?? null,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
    }

    res.clearCookie(
      ACCESS_TOKEN_COOKIE,
      getBaseCookieOptions(this.isProduction()),
    );
    return { message: 'Logged out successfully' };
  }

  @Get('profile/check-name')
  @UseGuards(JwtAuthGuard)
  async checkDisplayName(
    @Req() req: AuthenticatedRequest,
    @Query() query: CheckDisplayNameQueryDto,
  ): Promise<{ valid: boolean; available: boolean; reason?: string }> {
    return this.authService.checkDisplayNameAvailability(query.name, req.user.id);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ): Promise<{ user: SafeUser; message: string }> {
    return this.authService.updateProfile(req.user.id, dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: AuthenticatedRequest): SafeUser {
    return req.user;
  }

  private extractClientIp(req: Request): string | null {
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

  private getCookieOptions(rememberMe: boolean): CookieOptions {
    return getAuthCookieOptions(this.isProduction(), rememberMe);
  }
}
