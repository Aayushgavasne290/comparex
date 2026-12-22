import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { IsNull, Repository } from 'typeorm';
import { SafeUser, User, UserRole } from '../users/user.entity';
import { normalizePhoneNumber, UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import {
  RequestResetOtpDto,
  ResetPasswordWithOtpDto,
  VerifyResetOtpDto,
} from './dto/otp.dto';
import { CompleteRegistrationDto, RegisterDto } from './dto/register.dto';
import { SERVER_BOOT_ID, THIRTY_DAYS_JWT_EXPIRY } from './auth-session';
import { JwtPayload } from './guards/jwt-auth.guard';
import { OtpChannel, OtpCode, OtpPurpose } from './otp-code.entity';

const BCRYPT_SALT_ROUNDS = 10;
const OTP_EXPIRY_MINUTES = 5;
const OTP_EXPIRY_SECONDS = OTP_EXPIRY_MINUTES * 60;
const MAX_OTP_ATTEMPTS = 5;

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
}

export interface RequestResetOtpResult {
  message: string;
  channel: OtpChannel;
  maskedTarget: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface RequestRegistrationOtpResult {
  message: string;
  maskedEmail: string;
  maskedPhone: string;
  expiresInSeconds: number;
  devEmailOtp?: string;
  devPhoneOtp?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(OtpCode)
    private readonly otpRepository: Repository<OtpCode>,
  ) {}

  async requestRegistrationOtps(
    dto: RegisterDto,
  ): Promise<RequestRegistrationOtpResult> {
    const email = dto.email.trim().toLowerCase();
    const phoneNumber = normalizePhoneNumber(dto.phoneNumber);

    await this.assertUniqueEmailAndPhone(email, phoneNumber);

    const emailOtp = await this.issueOtp({
      userId: null,
      purpose: OtpPurpose.REGISTER_EMAIL,
      channel: OtpChannel.EMAIL,
      target: email,
    });

    const phoneOtp = await this.issueOtp({
      userId: null,
      purpose: OtpPurpose.REGISTER_PHONE,
      channel: OtpChannel.PHONE,
      target: phoneNumber,
    });

    const maskedEmail = this.maskTarget(OtpChannel.EMAIL, email);
    const maskedPhone = this.maskTarget(OtpChannel.PHONE, phoneNumber);
    const isProduction = this.isProduction();

    return {
      message: `OTPs sent to your email (${maskedEmail}) and mobile number (${maskedPhone}).`,
      maskedEmail,
      maskedPhone,
      expiresInSeconds: OTP_EXPIRY_SECONDS,
      ...(isProduction ? {} : { devEmailOtp: emailOtp, devPhoneOtp: phoneOtp }),
    };
  }

  async register(registerDto: CompleteRegistrationDto): Promise<AuthResult> {
    const email = registerDto.email.trim().toLowerCase();
    const phoneNumber = normalizePhoneNumber(registerDto.phoneNumber);

    await this.assertUniqueEmailAndPhone(email, phoneNumber);

    const emailOtpRecord = await this.validateActiveOtp(
      email,
      OtpPurpose.REGISTER_EMAIL,
      registerDto.emailOtp,
      'Email',
    );
    const phoneOtpRecord = await this.validateActiveOtp(
      phoneNumber,
      OtpPurpose.REGISTER_PHONE,
      registerDto.phoneOtp,
      'Mobile',
    );

    const now = new Date();
    emailOtpRecord.usedAt = now;
    phoneOtpRecord.usedAt = now;
    await this.otpRepository.save([emailOtpRecord, phoneOtpRecord]);

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      BCRYPT_SALT_ROUNDS,
    );

    const createdUser = await this.usersService.create({
      name: registerDto.name.trim(),
      email,
      phoneNumber,
      passwordHash,
      role: UserRole.USER,
    });

    return this.buildAuthResult(createdUser);
  }

  async login(loginDto: LoginDto): Promise<AuthResult> {
    const email = loginDto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email, true);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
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
  ): Promise<RequestResetOtpResult> {
    const { user, channel, target } =
      await this.usersService.findByEmailOrPhone(dto.identifier);

    if (!user) {
      throw new BadRequestException(
        'No account found with that email or mobile number',
      );
    }

    const otpChannel =
      channel === 'EMAIL' ? OtpChannel.EMAIL : OtpChannel.PHONE;

    const otp = await this.issueOtp({
      userId: user.id,
      purpose: OtpPurpose.RESET_PASSWORD,
      channel: otpChannel,
      target,
    });

    const maskedTarget = this.maskTarget(otpChannel, target);
    const channelLabel =
      otpChannel === OtpChannel.EMAIL ? 'email' : 'mobile number';

    return {
      message: `A 6-digit OTP has been sent to your ${channelLabel} (${maskedTarget}).`,
      channel: otpChannel,
      maskedTarget,
      expiresInSeconds: OTP_EXPIRY_SECONDS,
      ...(this.isProduction() ? {} : { devOtp: otp }),
    };
  }

  async verifyResetOtp(
    dto: VerifyResetOtpDto,
  ): Promise<{ valid: boolean; message: string }> {
    const { user, target } = await this.usersService.findByEmailOrPhone(
      dto.identifier,
    );

    if (!user) {
      throw new BadRequestException('Invalid email, mobile number, or OTP');
    }

    await this.validateActiveOtp(
      target,
      OtpPurpose.RESET_PASSWORD,
      dto.otp,
      'Reset',
    );

    return {
      valid: true,
      message: 'OTP verified. Enter your new password.',
    };
  }

  async resetPasswordWithOtp(
    dto: ResetPasswordWithOtpDto,
  ): Promise<{ message: string }> {
    const { user, target } = await this.usersService.findByEmailOrPhone(
      dto.identifier,
    );

    if (!user) {
      throw new BadRequestException('Invalid email, mobile number, or OTP');
    }

    const otpRecord = await this.validateActiveOtp(
      target,
      OtpPurpose.RESET_PASSWORD,
      dto.otp,
      'Reset',
    );

    otpRecord.usedAt = new Date();
    await this.otpRepository.save(otpRecord);

    const passwordHash = await bcrypt.hash(
      dto.newPassword,
      BCRYPT_SALT_ROUNDS,
    );
    await this.usersService.updatePassword(user.id, passwordHash);

    return {
      message: 'Password reset successfully. You can now sign in.',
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

  private async issueOtp(params: {
    userId: string | null;
    purpose: OtpPurpose;
    channel: OtpChannel;
    target: string;
  }): Promise<string> {
    await this.otpRepository.update(
      { target: params.target, purpose: params.purpose, usedAt: IsNull() },
      { usedAt: new Date() },
    );

    const otp = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);

    const record = this.otpRepository.create({
      userId: params.userId,
      purpose: params.purpose,
      channel: params.channel,
      target: params.target,
      codeHash: this.hashOtp(otp),
      attempts: 0,
      expiresAt,
      usedAt: null,
    });

    await this.otpRepository.save(record);

    const masked = this.maskTarget(params.channel, params.target);
    this.logger.log(
      `[OTP][${params.purpose}][${params.channel}] Code for ${masked}: ${otp}`,
    );

    return otp;
  }

  private async validateActiveOtp(
    target: string,
    purpose: OtpPurpose,
    submittedOtp: string,
    label: string,
  ): Promise<OtpCode> {
    const otpRecord = await this.otpRepository.findOne({
      where: { target, purpose, usedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });

    if (!otpRecord) {
      throw new BadRequestException(
        `No active ${label.toLowerCase()} OTP found. Please request a new OTP.`,
      );
    }

    if (otpRecord.expiresAt.getTime() < Date.now()) {
      otpRecord.usedAt = new Date();
      await this.otpRepository.save(otpRecord);
      throw new BadRequestException(
        `${label} OTP has expired. Please request a new OTP.`,
      );
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      otpRecord.usedAt = new Date();
      await this.otpRepository.save(otpRecord);
      throw new BadRequestException(
        `Too many invalid ${label.toLowerCase()} OTP attempts. Please request a new OTP.`,
      );
    }

    const expectedHash = Buffer.from(otpRecord.codeHash, 'hex');
    const actualHash = Buffer.from(this.hashOtp(submittedOtp), 'hex');
    const isMatch =
      expectedHash.length === actualHash.length &&
      crypto.timingSafeEqual(expectedHash, actualHash);

    if (!isMatch) {
      otpRecord.attempts += 1;
      await this.otpRepository.save(otpRecord);
      throw new BadRequestException(
        `Invalid ${label.toLowerCase()} OTP. Please check and try again.`,
      );
    }

    return otpRecord;
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }

  private hashOtp(otp: string): string {
    return crypto.createHash('sha256').update(otp).digest('hex');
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
