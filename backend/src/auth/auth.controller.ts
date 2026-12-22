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
import { CookieOptions, Response } from 'express';
import { SafeUser } from '../users/user.entity';
import {
  ACCESS_TOKEN_COOKIE,
  getAuthCookieOptions,
  getBaseCookieOptions,
} from './auth-session';
import {
  AuthService,
  RequestRegistrationOtpResult,
  RequestResetOtpResult,
} from './auth.service';
import { LoginDto } from './dto/login.dto';
import {
  RequestResetOtpDto,
  ResetPasswordWithOtpDto,
  VerifyResetOtpDto,
} from './dto/otp.dto';
import { CompleteRegistrationDto, RegisterDto } from './dto/register.dto';
import { AuthenticatedRequest, JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('register/request-otp')
  @HttpCode(HttpStatus.OK)
  async requestRegistrationOtps(
    @Body() registerDto: RegisterDto,
  ): Promise<RequestRegistrationOtpResult> {
    return this.authService.requestRegistrationOtps(registerDto);
  }

  @Post('register')
  async register(
    @Body() registerDto: CompleteRegistrationDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: SafeUser }> {
    const { user, accessToken } = await this.authService.register(registerDto);
    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, this.getCookieOptions(false));
    return { user };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: SafeUser }> {
    const rememberMe = Boolean(loginDto.rememberMe);
    const { user, accessToken } = await this.authService.login(loginDto);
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
  ): Promise<RequestResetOtpResult> {
    return this.authService.requestResetOtp(dto);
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
  ): Promise<{ message: string }> {
    return this.authService.resetPasswordWithOtp(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response): { message: string } {
    res.clearCookie(
      ACCESS_TOKEN_COOKIE,
      getBaseCookieOptions(this.isProduction()),
    );
    return { message: 'Logged out successfully' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: AuthenticatedRequest): SafeUser {
    return req.user;
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }

  /**
   * Shared cookie configuration for issuing the JWT cookie.
   */
  private getCookieOptions(rememberMe: boolean): CookieOptions {
    return getAuthCookieOptions(this.isProduction(), rememberMe);
  }
}
