import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { SERVER_BOOT_ID } from '../auth/auth-session';
import { OtpChannel, OtpPurpose } from '../auth/otp-code.entity';
import { OtpService } from '../auth/otp.service';
import { SafeUser, User, UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { AdminLoginAttempt } from './admin-login-attempt.entity';
import { AuditLogService } from './audit-log.service';
import { AdminLoginDto, AdminVerifyOtpDto } from './dto/admin-auth.dto';
import {
  ADMIN_IDLE_JWT_EXPIRY,
  AdminJwtPayload,
} from './guards/admin.guard';

export const ADMIN_MAX_FAILED_ATTEMPTS = 5;
export const ADMIN_LOCKOUT_MINUTES = 15;
export const ADMIN_LOCKOUT_MS = ADMIN_LOCKOUT_MINUTES * 60 * 1000;

interface AdminOtpChallengePayload {
  sub: string;
  purpose: 'ADMIN_OTP_CHALLENGE';
  bootId: string;
}

export interface AdminLoginChallengeResponse {
  message: string;
  challengeToken: string;
  maskedEmail: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
}

@Injectable()
export class AdminAuthService {
  constructor(
    @InjectRepository(AdminLoginAttempt)
    private readonly attemptRepo: Repository<AdminLoginAttempt>,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly otpService: OtpService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async startLogin(
    dto: AdminLoginDto,
    ipAddress: string | null = null,
  ): Promise<AdminLoginChallengeResponse> {
    const email = dto.email.trim().toLowerCase();
    const attemptKey = this.buildAttemptKey(email, ipAddress);

    await this.assertNotLocked(attemptKey, email);

    const user = await this.usersService.findByEmail(email, true);
    const passwordMatches =
      user && user.passwordHash
        ? await bcrypt.compare(dto.password, user.passwordHash)
        : false;

    if (!user || user.isBlocked || user.role !== UserRole.ADMIN || !passwordMatches) {
      await this.recordFailure(attemptKey, email, ipAddress, 'PASSWORD');
      throw new UnauthorizedException('Invalid admin credentials.');
    }

    const summary = await this.otpService.issueAndSendOtp({
      userId: user.id,
      purpose: OtpPurpose.ADMIN_LOGIN,
      channel: OtpChannel.EMAIL,
      target: user.email,
      requestIp: ipAddress,
    });

    const challengeToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        purpose: 'ADMIN_OTP_CHALLENGE',
        bootId: SERVER_BOOT_ID,
      } satisfies AdminOtpChallengePayload,
      { expiresIn: '5m' },
    );

    return {
      message: `A 6-digit verification OTP has been sent to ${this.maskEmail(user.email)}.`,
      challengeToken,
      maskedEmail: this.maskEmail(user.email),
      expiresInSeconds: summary.expiresInSeconds,
      cooldownSeconds: summary.cooldownSeconds,
    };
  }

  async resendOtp(
    challengeToken: string,
    ipAddress: string | null = null,
  ): Promise<AdminLoginChallengeResponse> {
    const user = await this.resolveChallengeUser(challengeToken);
    const attemptKey = this.buildAttemptKey(user.email, ipAddress);
    await this.assertNotLocked(attemptKey, user.email);

    const summary = await this.otpService.issueAndSendOtp({
      userId: user.id,
      purpose: OtpPurpose.ADMIN_LOGIN,
      channel: OtpChannel.EMAIL,
      target: user.email,
      requestIp: ipAddress,
    });

    const nextChallengeToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        purpose: 'ADMIN_OTP_CHALLENGE',
        bootId: SERVER_BOOT_ID,
      } satisfies AdminOtpChallengePayload,
      { expiresIn: '5m' },
    );

    return {
      message: `A fresh 6-digit OTP has been sent to ${this.maskEmail(user.email)}.`,
      challengeToken: nextChallengeToken,
      maskedEmail: this.maskEmail(user.email),
      expiresInSeconds: summary.expiresInSeconds,
      cooldownSeconds: summary.cooldownSeconds,
    };
  }

  async verifyOtp(
    dto: AdminVerifyOtpDto,
    ipAddress: string | null = null,
  ): Promise<{ admin: SafeUser; accessToken: string }> {
    const user = await this.resolveChallengeUser(dto.challengeToken);
    const attemptKey = this.buildAttemptKey(user.email, ipAddress);

    await this.assertNotLocked(attemptKey, user.email);

    try {
      await this.otpService.verifyOtp({
        target: user.email,
        purpose: OtpPurpose.ADMIN_LOGIN,
        code: dto.otp,
        consume: true,
      });
    } catch (error) {
      await this.recordFailure(attemptKey, user.email, ipAddress, 'OTP');
      throw error;
    }

    await this.resetFailures(attemptKey);

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        sessionType: 'ADMIN',
        bootId: SERVER_BOOT_ID,
      } satisfies AdminJwtPayload,
      { expiresIn: ADMIN_IDLE_JWT_EXPIRY },
    );

    await this.auditLogService.record({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ADMIN_LOGIN',
      entityType: 'admin_session',
      entityId: user.id,
      summary: 'Admin signed in with password and Email OTP.',
      ipAddress,
    });

    return {
      admin: this.usersService.toSafeUser(user),
      accessToken,
    };
  }

  private async resolveChallengeUser(challengeToken: string): Promise<User> {
    let payload: AdminOtpChallengePayload;
    try {
      payload = await this.jwtService.verifyAsync<AdminOtpChallengePayload>(
        challengeToken,
      );
    } catch {
      throw new UnauthorizedException(
        'Admin login session expired. Please sign in again.',
      );
    }

    if (
      payload.purpose !== 'ADMIN_OTP_CHALLENGE' ||
      payload.bootId !== SERVER_BOOT_ID
    ) {
      throw new UnauthorizedException(
        'Invalid admin verification challenge. Please sign in again.',
      );
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || user.isBlocked || user.role !== UserRole.ADMIN) {
      throw new UnauthorizedException('Invalid admin credentials.');
    }

    return user;
  }

  private buildAttemptKey(email: string, ipAddress: string | null): string {
    return `${email.trim().toLowerCase()}|${(ipAddress ?? 'unknown').trim()}`;
  }

  private async assertNotLocked(attemptKey: string, email: string): Promise<void> {
    const now = new Date();
    const record = await this.attemptRepo.findOne({
      where: [{ attemptKey }, { email }],
      order: { lockedUntil: 'DESC' },
    });

    if (record?.lockedUntil && record.lockedUntil.getTime() > now.getTime()) {
      const remainingMinutes = Math.ceil(
        (record.lockedUntil.getTime() - now.getTime()) / 60000,
      );
      throw new HttpException(
        `Too many failed admin login attempts. Try again in ${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async recordFailure(
    attemptKey: string,
    email: string,
    ipAddress: string | null,
    stage: 'PASSWORD' | 'OTP',
  ): Promise<void> {
    const now = new Date();
    let record = await this.attemptRepo.findOne({ where: { attemptKey } });
    if (!record) {
      record = this.attemptRepo.create({
        attemptKey,
        email,
        ipAddress,
        failedAttempts: 0,
        lockedUntil: null,
        lastAttemptAt: now,
      });
    }

    if (record.lockedUntil && record.lockedUntil.getTime() <= now.getTime()) {
      record.failedAttempts = 0;
      record.lockedUntil = null;
    }

    record.failedAttempts += 1;
    record.lastAttemptAt = now;
    record.ipAddress = ipAddress;

    if (record.failedAttempts >= ADMIN_MAX_FAILED_ATTEMPTS) {
      record.lockedUntil = new Date(now.getTime() + ADMIN_LOCKOUT_MS);
    }

    await this.attemptRepo.save(record);

    await this.auditLogService.record({
      actorId: null,
      actorEmail: email,
      action: 'ADMIN_LOGIN_FAILED',
      entityType: 'admin_session',
      entityId: null,
      summary: `Failed admin login (${stage}) attempt #${record.failedAttempts}${record.lockedUntil ? ' (15m lockout triggered)' : ''}.`,
      ipAddress,
    });

    if (record.lockedUntil) {
      throw new HttpException(
        `Too many failed admin login attempts. Locked for ${ADMIN_LOCKOUT_MINUTES} minutes.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async resetFailures(attemptKey: string): Promise<void> {
    await this.attemptRepo.update(
      { attemptKey },
      { failedAttempts: 0, lockedUntil: null },
    );
  }

  private maskEmail(email: string): string {
    const [local = '', domain = ''] = email.split('@');
    if (local.length <= 2) return `${local[0] ?? '*'}*@${domain}`;
    return `${local.slice(0, 2)}${'*'.repeat(Math.min(local.length - 2, 5))}@${domain}`;
  }
}
