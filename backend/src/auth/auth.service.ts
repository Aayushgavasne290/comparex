import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { ActivityService } from '../activity/activity.service';
import { RequestMeta } from '../activity/request-meta';
import { FirebaseAuthService } from '../notifications/firebase-auth.service';
import {
  DEFAULT_AVATAR_CONFIG,
  sanitizeAvatarConfig,
  validateDisplayName,
} from '../users/identity.types';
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
import { UpdateProfileDto } from './dto/profile.dto';
import { CompleteRegistrationDto, RegisterDto } from './dto/register.dto';
import { JwtPayload } from './guards/jwt-auth.guard';
import { OtpChannel, OtpPurpose } from './otp-code.entity';
import { OtpService } from './otp.service';

const BCRYPT_SALT_ROUNDS = 12;
const E164_PHONE_REGEX = /^\+[1-9]\d{9,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
}

export type OtpDeliveryMode = 'EMAIL' | 'FIREBASE';

export interface RequestResetOtpResult {
  message: string;
  channel: OtpChannel;
  deliveryMode: OtpDeliveryMode;
  expiresInSeconds: number;
  cooldownSeconds: number;
}

export interface RequestOtpDeliveryResult {
  message: string;
  channel: OtpChannel;
  deliveryMode: OtpDeliveryMode;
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
    private readonly firebaseAuthService: FirebaseAuthService,
    @Optional() private readonly activityService?: ActivityService,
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
    const maskedTarget = this.maskTarget(channel, target);

    if (channel === OtpChannel.PHONE) {
      this.assertFirebasePhoneConfigured();
      return {
        message: `Ready to verify your mobile number (${maskedTarget}) via Firebase SMS OTP.`,
        channel,
        deliveryMode: 'FIREBASE',
        maskedTarget,
        expiresInSeconds: this.otpService.getExpiryMinutes() * 60,
        cooldownSeconds: this.otpService.getCooldownSeconds(),
      };
    }

    const summary = await this.otpService.issueAndSendOtp({
      userId: null,
      purpose: OtpPurpose.SIGNUP,
      channel: OtpChannel.EMAIL,
      target,
      requestIp,
    });

    return {
      message: `A 6-digit verification OTP has been sent to your email address (${maskedTarget}).`,
      channel,
      deliveryMode: 'EMAIL',
      maskedTarget,
      expiresInSeconds: summary.expiresInSeconds,
      cooldownSeconds: summary.cooldownSeconds,
    };
  }

  async register(
    registerDto: CompleteRegistrationDto,
    meta: RequestMeta = { ipAddress: null, userAgent: null },
  ): Promise<AuthResult> {
    const email = registerDto.email.trim().toLowerCase();
    const phoneNumber = normalizePhoneNumber(registerDto.phoneNumber);
    const channel = registerDto.channel ?? OtpChannel.EMAIL;

    try {
      await this.assertUniqueEmailAndPhone(email, phoneNumber);

      if (channel === OtpChannel.PHONE) {
        await this.firebaseAuthService.verifyPhoneIdToken(
          registerDto.firebaseIdToken,
          phoneNumber,
        );
      } else {
        await this.otpService.verifyOtp({
          target: email,
          purpose: OtpPurpose.SIGNUP,
          code: registerDto.otp ?? '',
          consume: true,
        });
      }

      const passwordHash = await bcrypt.hash(
        registerDto.password,
        BCRYPT_SALT_ROUNDS,
      );

      let validatedDisplayName: string | null = null;
      if (registerDto.displayName) {
        const check = validateDisplayName(registerDto.displayName);
        if (!check.valid) {
          throw new BadRequestException(check.reason ?? 'Invalid display name.');
        }
        const taken = await this.usersService.isDisplayNameTaken?.(
          check.normalized,
        );
        if (taken) {
          throw new ConflictException(
            'That display name is already taken. Try another one.',
          );
        }
        validatedDisplayName = check.normalized;
      }

      const createdUser = await this.usersService.create({
        name: registerDto.name.trim(),
        displayName: validatedDisplayName,
        persona: registerDto.persona ?? null,
        avatarConfig: registerDto.avatarConfig
          ? sanitizeAvatarConfig(registerDto.avatarConfig)
          : { ...DEFAULT_AVATAR_CONFIG },
        email,
        phoneNumber,
        emailVerified: channel === OtpChannel.EMAIL,
        phoneVerified: channel === OtpChannel.PHONE,
        passwordHash,
        role: UserRole.USER,
      });

      await this.usersService.recordLoginSuccess?.(createdUser.id);
      await this.activityService?.recordAuthEvent({
        userId: createdUser.id,
        email: createdUser.email,
        eventType: 'SIGNUP',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        success: true,
      });

      return this.buildAuthResult(createdUser, false);
    } catch (error) {
      await this.activityService?.recordAuthEvent({
        userId: null,
        email,
        eventType: 'SIGNUP',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        success: false,
        failureReason:
          error instanceof ConflictException
            ? 'Email or phone already registered'
            : 'Signup verification failed',
      });
      throw error;
    }
  }

  async login(
    loginDto: LoginDto,
    meta: RequestMeta = { ipAddress: null, userAgent: null },
  ): Promise<AuthResult> {
    const email = loginDto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email, true);

    if (!user) {
      await this.activityService?.recordAuthEvent({
        userId: null,
        email,
        eventType: 'LOGIN',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        success: false,
        failureReason: 'Invalid credentials',
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.isBlocked) {
      await this.activityService?.recordAuthEvent({
        userId: user.id,
        email: user.email,
        eventType: 'LOGIN',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        success: false,
        failureReason: 'Account suspended',
      });
      throw new UnauthorizedException(
        'This account has been suspended. Please contact support.',
      );
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      await this.activityService?.recordAuthEvent({
        userId: user.id,
        email: user.email,
        eventType: 'LOGIN',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        success: false,
        failureReason: 'Invalid password',
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.usersService.recordLoginSuccess?.(user.id);
    await this.activityService?.recordAuthEvent({
      userId: user.id,
      email: user.email,
      eventType: 'LOGIN',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      success: true,
    });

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

    if (channel === OtpChannel.PHONE) {
      this.assertFirebasePhoneConfigured();
      return {
        message:
          'Verify the 6-digit SMS OTP sent via Firebase to reset your password.',
        channel,
        deliveryMode: 'FIREBASE',
        expiresInSeconds,
        cooldownSeconds,
      };
    }

    if (user) {
      const summary = await this.otpService.issueAndSendOtp({
        userId: user.id,
        purpose: OtpPurpose.RESET_PASSWORD,
        channel: OtpChannel.EMAIL,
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
      deliveryMode: 'EMAIL',
      expiresInSeconds,
      cooldownSeconds,
    };
  }

  async verifyResetOtp(
    dto: VerifyResetOtpDto,
  ): Promise<{ valid: boolean; message: string }> {
    const { channel, target, user } = await this.resolveResetInput(
      dto.identifier,
      dto.channel,
    );

    if (!user) {
      throw new BadRequestException(
        'Invalid or expired OTP. Please request a new OTP.',
      );
    }

    if (channel === OtpChannel.PHONE) {
      await this.firebaseAuthService.verifyPhoneIdToken(
        dto.firebaseIdToken,
        target,
      );
    } else {
      await this.otpService.verifyOtp({
        target,
        purpose: OtpPurpose.RESET_PASSWORD,
        code: dto.otp ?? '',
        consume: false,
      });
    }

    return {
      valid: true,
      message: 'OTP verified. Enter your new password.',
    };
  }

  async resetPasswordWithOtp(
    dto: ResetPasswordWithOtpDto,
    meta: RequestMeta = { ipAddress: null, userAgent: null },
  ): Promise<{ message: string }> {
    const { channel, target, user } = await this.resolveResetInput(
      dto.identifier,
      dto.channel,
    );

    if (!user) {
      await this.activityService?.recordAuthEvent({
        userId: null,
        email: target,
        eventType: 'PASSWORD_RESET',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        success: false,
        failureReason: 'Account not found',
      });
      throw new BadRequestException(
        'Invalid or expired OTP. Please request a new OTP.',
      );
    }

    try {
      if (channel === OtpChannel.PHONE) {
        await this.firebaseAuthService.verifyPhoneIdToken(
          dto.firebaseIdToken,
          target,
        );
      } else {
        await this.otpService.verifyOtp({
          target,
          purpose: OtpPurpose.RESET_PASSWORD,
          code: dto.otp ?? '',
          consume: true,
        });
      }
    } catch (error) {
      await this.activityService?.recordAuthEvent({
        userId: user.id,
        email: user.email,
        eventType: 'PASSWORD_RESET',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        success: false,
        failureReason: 'Invalid or expired reset OTP',
      });
      throw error;
    }

    const passwordHash = await bcrypt.hash(
      dto.newPassword,
      BCRYPT_SALT_ROUNDS,
    );
    await this.usersService.updatePassword(user.id, passwordHash);

    await this.activityService?.recordAuthEvent({
      userId: user.id,
      email: user.email,
      eventType: 'PASSWORD_RESET',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      success: true,
    });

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
    const maskedTarget = this.maskTarget(dto.channel, target);

    if (dto.channel === OtpChannel.PHONE) {
      this.assertFirebasePhoneConfigured();
      return {
        message: `Ready to verify your mobile number (${maskedTarget}) via Firebase SMS OTP.`,
        channel: dto.channel,
        deliveryMode: 'FIREBASE',
        maskedTarget,
        expiresInSeconds: this.otpService.getExpiryMinutes() * 60,
        cooldownSeconds: this.otpService.getCooldownSeconds(),
      };
    }

    const summary = await this.otpService.issueAndSendOtp({
      userId: user.id,
      purpose: OtpPurpose.VERIFY_ACCOUNT,
      channel: OtpChannel.EMAIL,
      target,
      requestIp,
    });

    return {
      message: `A 6-digit verification OTP has been sent to your email address (${maskedTarget}).`,
      channel: dto.channel,
      deliveryMode: 'EMAIL',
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

    if (dto.channel === OtpChannel.PHONE) {
      await this.firebaseAuthService.verifyPhoneIdToken(
        dto.firebaseIdToken,
        target,
      );
    } else {
      await this.otpService.verifyOtp({
        target,
        purpose: OtpPurpose.VERIFY_ACCOUNT,
        code: dto.otp ?? '',
        consume: true,
      });
    }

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

  async checkDisplayNameAvailability(
    rawName: string,
    currentUserId?: string,
  ): Promise<{ valid: boolean; available: boolean; reason?: string }> {
    const check = validateDisplayName(rawName);
    if (!check.valid) {
      return { valid: false, available: false, reason: check.reason };
    }
    const taken = await this.usersService.isDisplayNameTaken(
      check.normalized,
      currentUserId,
    );
    if (taken) {
      return {
        valid: true,
        available: false,
        reason: 'That display name is already taken. Try another one.',
      };
    }
    return { valid: true, available: true };
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<{ user: SafeUser; message: string }> {
    const existing = await this.usersService.findById(userId);
    if (!existing) {
      throw new NotFoundException('Account not found.');
    }

    const updates: {
      displayName?: string | null;
      persona?: UpdateProfileDto['persona'] | null;
      avatarConfig?: ReturnType<typeof sanitizeAvatarConfig>;
    } = {};

    if (dto.displayName !== undefined) {
      const check = validateDisplayName(dto.displayName);
      if (!check.valid) {
        throw new BadRequestException(check.reason ?? 'Invalid display name.');
      }
      const taken = await this.usersService.isDisplayNameTaken(
        check.normalized,
        userId,
      );
      if (taken) {
        throw new ConflictException(
          'That display name is already taken. Pick another or regenerate.',
        );
      }
      updates.displayName = check.normalized;
    }

    if (dto.persona !== undefined) {
      updates.persona = dto.persona;
    }

    if (dto.avatarConfig !== undefined) {
      updates.avatarConfig = sanitizeAvatarConfig(dto.avatarConfig);
    }

    const updated = await this.usersService.updateProfile(userId, updates);
    if (!updated) {
      throw new NotFoundException('Account not found.');
    }

    return {
      user: this.usersService.toSafeUser(updated),
      message: 'CompareX identity saved.',
    };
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

  private assertFirebasePhoneConfigured(): void {
    if (!this.firebaseAuthService.isConfigured()) {
      throw new ServiceUnavailableException(
        'Firebase Phone Authentication is not configured yet. Add FIREBASE_PROJECT_ID in backend/.env and VITE_FIREBASE_* in frontend/.env.',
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
    const sv = user.sessionVersion ?? 1;
    const payload: JwtPayload = rememberMe
      ? { sub: user.id, role: user.role, rememberMe: true, sv }
      : {
          sub: user.id,
          role: user.role,
          rememberMe: false,
          bootId: SERVER_BOOT_ID,
          sv,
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
