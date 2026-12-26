import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { SafeUser, User, UserRole } from '../users/user.entity';
import { normalizePhoneNumber, UsersService } from '../users/users.service';
import { SERVER_BOOT_ID, THIRTY_DAYS_JWT_EXPIRY } from './auth-session';
import { LoginDto } from './dto/login.dto';
import {
  ConfirmVerifyAccountOtpDto,
  RequestResetOtpDto,
  RequestVerifyAccountOtpDto,
  ResetPasswordWithOtpDto,
  VerifyResetOtpDto,
} from './dto/otp.dto';
import { CompleteRegistrationDto, RegisterDto } from './dto/register.dto';
import { JwtPayload } from './guards/jwt-auth.guard';
import { OtpChannel, OtpPurpose } from './otp-code.entity';
import { OtpService } from './otp.service';

const BCRYPT_SALT_ROUNDS = 10;
const E164_PHONE_REGEX = /^\+[1-9]\d{9,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
}

export interface RequestResetOtpResult {
  message: string;
  channel: OtpChannel;
  expiresInSeconds: number;
  cooldownSeconds: number;
}

export interface RequestOtpDeliveryResult {
  message: string;
  channel: OtpChannel;
  maskedTarget: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly otpService: OtpService,
  ) {}

  async requestRegistrationOtp(
    dto: RegisterDto,
    requestIp: string | null = null,
  ): Promise<RequestOtpDeliveryResult> {
    const email = dto.email.trim().toLowerCase();
    const phoneNumber = normalizePhoneNumber(dto.phoneNumber);
    const channel = dto.channel ?? OtpChannel.EMAIL;

    await this.assertUniqueEmailAndPhone(email, phoneNumber);

    const target = channel === OtpChannel.EMAIL ? email : phoneNumber;
    const summary = await this.otpService.issueAndSendOtp({
      userId: null,
      purpose: OtpPurpose.SIGNUP,
      channel,
      target,
      requestIp,
    });

    const maskedTarget = this.maskTarget(channel, target);
    const channelText =
      channel === OtpChannel.EMAIL ? 'email address' : 'mobile number';

    return {
      message: `A 6-digit verification OTP has been sent to your ${channelText} (${maskedTarget}).`,
      channel,
      maskedTarget,
      expiresInSeconds: summary.expiresInSeconds,
      cooldownSeconds: summary.cooldownSeconds,
    };
  }

  async register(registerDto: CompleteRegistrationDto): Promise<AuthResult> {
    const email = registerDto.email.trim().toLowerCase();
    const phoneNumber = normalizePhoneNumber(registerDto.phoneNumber);
    const channel = registerDto.channel ?? OtpChannel.EMAIL;

    await this.assertUniqueEmailAndPhone(email, phoneNumber);

    const target = channel === OtpChannel.EMAIL ? email : phoneNumber;
    await this.otpService.verifyOtp({
      target,
      purpose: OtpPurpose.SIGNUP,
      code: registerDto.otp,
      consume: true,
    });

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      BCRYPT_SALT_ROUNDS,
    );

    const createdUser = await this.usersService.create({
      name: registerDto.name.trim(),
      email,
      phoneNumber,
      emailVerified: channel === OtpChannel.EMAIL,
      phoneVerified: channel === OtpChannel.PHONE,
      passwordHash,
      role: UserRole.USER,
    });

    return this.buildAuthResult(createdUser, false);
  }

  async login(loginDto: LoginDto): Promise<AuthResult> {
    const email = loginDto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email, true);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.isBlocked) {
      throw new UnauthorizedException(
        'This account has been suspended. Please contact support.',
      );
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResult(user, Boolean(loginDto.rememberMe));
  }

  async requestResetOtp(
    dto: RequestResetOtpDto,
    requestIp: string | null = null,
  ): Promise<RequestResetOtpResult> {
    const { channel, target, user } = await this.resolveResetInput(
      dto.identifier,
      dto.channel,
    );

    let expiresInSeconds = this.otpService.getExpiryMinutes() * 60;
    let cooldownSeconds = this.otpService.getCooldownSeconds();

    if (user) {
      const summary = await this.otpService.issueAndSendOtp({
        userId: user.id,
        purpose: OtpPurpose.RESET_PASSWORD,
        channel,
        target,
        requestIp,
      });
      expiresInSeconds = summary.expiresInSeconds;
      cooldownSeconds = summary.cooldownSeconds;
    } else {
      await this.otpService.enforceResetProbeRateLimit(requestIp);
    }

    // Generic message regardless of account existence to prevent user enumeration.
    return {
      message:
        'If an account matches those details, a 6-digit verification OTP has been sent. It expires in 5 minutes.',
      channel,
      expiresInSeconds,
      cooldownSeconds,
    };
  }

  async verifyResetOtp(
    dto: VerifyResetOtpDto,
  ): Promise<{ valid: boolean; message: string }> {
    const { target, user } = await this.resolveResetInput(
      dto.identifier,
      dto.channel,
    );

    if (!user) {
      throw new BadRequestException(
        'Invalid or expired OTP. Please request a new OTP.',
      );
    }

    await this.otpService.verifyOtp({
      target,
      purpose: OtpPurpose.RESET_PASSWORD,
      code: dto.otp,
      consume: false,
    });

    return {
      valid: true,
      message: 'OTP verified. Enter your new password.',
    };
  }

  async resetPasswordWithOtp(
    dto: ResetPasswordWithOtpDto,
  ): Promise<{ message: string }> {
    const { target, user } = await this.resolveResetInput(
      dto.identifier,
      dto.channel,
    );

    if (!user) {
      throw new BadRequestException(
        'Invalid or expired OTP. Please request a new OTP.',
      );
    }

    await this.otpService.verifyOtp({
      target,
      purpose: OtpPurpose.RESET_PASSWORD,
      code: dto.otp,
      consume: true,
    });

    const passwordHash = await bcrypt.hash(
      dto.newPassword,
      BCRYPT_SALT_ROUNDS,
    );
    await this.usersService.updatePassword(user.id, passwordHash);

    return {
      message: 'Password reset successfully. You can now sign in.',
    };
  }

  async requestAccountVerificationOtp(
    userId: string,
    dto: RequestVerifyAccountOtpDto,
    requestIp: string | null = null,
  ): Promise<RequestOtpDeliveryResult> {
    const { user, target } = await this.resolveAccountVerificationTarget(
      userId,
      dto.channel,
      dto.phoneNumber,
    );

    const summary = await this.otpService.issueAndSendOtp({
      userId: user.id,
      purpose: OtpPurpose.VERIFY_ACCOUNT,
      channel: dto.channel,
      target,
      requestIp,
    });

    const maskedTarget = this.maskTarget(dto.channel, target);
    const channelText =
      dto.channel === OtpChannel.EMAIL ? 'email address' : 'mobile number';

    return {
      message: `A 6-digit verification OTP has been sent to your ${channelText} (${maskedTarget}).`,
      channel: dto.channel,
      maskedTarget,
      expiresInSeconds: summary.expiresInSeconds,
      cooldownSeconds: summary.cooldownSeconds,
    };
  }

  async confirmAccountVerification(
    userId: string,
    dto: ConfirmVerifyAccountOtpDto,
  ): Promise<{ user: SafeUser; message: string }> {
    const { user, target } = await this.resolveAccountVerificationTarget(
      userId,
      dto.channel,
      dto.phoneNumber,
    );

    await this.otpService.verifyOtp({
      target,
      purpose: OtpPurpose.VERIFY_ACCOUNT,
      code: dto.otp,
      consume: true,
    });

    const updated = await this.usersService.markVerified(
      user.id,
      dto.channel === OtpChannel.EMAIL
        ? { emailVerified: true }
        : { phoneVerified: true, phoneNumber: target },
    );

    return {
      user: this.usersService.toSafeUser(updated ?? user),
      message:
        dto.channel === OtpChannel.EMAIL
          ? 'Email verified successfully.'
          : 'Mobile number verified successfully.',
    };
  }

  private async resolveResetInput(
    rawIdentifier: string,
    explicitChannel?: OtpChannel,
  ): Promise<{
    channel: OtpChannel;
    target: string;
    user: User | null;
  }> {
    const trimmed = rawIdentifier.trim();
    const isEmailInput =
      explicitChannel === OtpChannel.EMAIL ||
      (!explicitChannel && trimmed.includes('@'));

    if (isEmailInput) {
      if (!EMAIL_REGEX.test(trimmed)) {
        throw new BadRequestException('Please enter a valid email address');
      }
      const target = trimmed.toLowerCase();
      const user = await this.usersService.findByEmail(target);
      return { channel: OtpChannel.EMAIL, target, user };
    }

    const normalizedPhone = normalizePhoneNumber(trimmed);
    if (!E164_PHONE_REGEX.test(normalizedPhone)) {
      throw new BadRequestException(
        'Enter mobile number in E.164 format (e.g. +919876543210)',
      );
    }

    const user = await this.usersService.findByPhoneNumber(normalizedPhone);
    return {
      channel: OtpChannel.PHONE,
      target: normalizedPhone,
      user,
    };
  }

  private async resolveAccountVerificationTarget(
    userId: string,
    channel: OtpChannel,
    submittedPhone?: string,
  ): Promise<{ user: User; target: string }> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }

    if (channel === OtpChannel.EMAIL) {
      if (user.emailVerified) {
        throw new BadRequestException('Your email is already verified.');
      }
      return { user, target: user.email };
    }

    const target = submittedPhone
      ? normalizePhoneNumber(submittedPhone)
      : user.phoneNumber;

    if (!target || !E164_PHONE_REGEX.test(target)) {
      throw new BadRequestException(
        'Enter mobile number in E.164 format (e.g. +919876543210)',
      );
    }

    if (user.phoneVerified && user.phoneNumber === target) {
      throw new BadRequestException('Your mobile number is already verified.');
    }

    const existingOwner = await this.usersService.findByPhoneNumber(target);
    if (existingOwner && existingOwner.id !== user.id) {
      throw new ConflictException(
        'An account with this mobile number already exists',
      );
    }

    return { user, target };
  }

  private async assertUniqueEmailAndPhone(
    email: string,
    phoneNumber: string,
  ): Promise<void> {
    const existingEmailUser = await this.usersService.findByEmail(email);
    if (existingEmailUser) {
      throw new ConflictException('An account with this email already exists');
    }

    const existingPhoneUser =
      await this.usersService.findByPhoneNumber(phoneNumber);
    if (existingPhoneUser) {
      throw new ConflictException(
        'An account with this mobile number already exists',
      );
    }
  }

  private maskTarget(channel: OtpChannel, target: string): string {
    if (channel === OtpChannel.EMAIL) {
      const [local, domain] = target.split('@');
      if (!domain) return target;
      const prefix = local.slice(0, Math.min(2, local.length));
      return `${prefix}***@${domain}`;
    }

    const visibleDigits = target.slice(-4);
    const hiddenCount = Math.max(2, target.length - 4);
    return `${'*'.repeat(hiddenCount)}${visibleDigits}`;
  }

  private async buildAuthResult(
    user: User,
    rememberMe = false,
  ): Promise<AuthResult> {
    const payload: JwtPayload = rememberMe
      ? { sub: user.id, role: user.role, rememberMe: true }
      : {
          sub: user.id,
          role: user.role,
          rememberMe: false,
          bootId: SERVER_BOOT_ID,
        };

    const accessToken = await this.jwtService.signAsync(
      payload,
      rememberMe ? { expiresIn: THIRTY_DAYS_JWT_EXPIRY } : undefined,
    );

    return {
      user: this.usersService.toSafeUser(user),
      accessToken,
    };
  }
}
