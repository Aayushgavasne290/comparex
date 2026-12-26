import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import { IsNull, MoreThanOrEqual, Repository } from 'typeorm';
import { EmailService } from '../notifications/email.service';
import { SMS_PROVIDER, SmsProvider } from '../notifications/sms.provider';
import { OtpChannel, OtpCode, OtpPurpose } from './otp-code.entity';

export const DEFAULT_OTP_EXPIRY_MINUTES = 5;
export const DEFAULT_OTP_COOLDOWN_SECONDS = 45;
export const DEFAULT_OTP_MAX_ATTEMPTS = 5;
export const DEFAULT_OTP_MAX_PER_HOUR = 5;

const PURPOSE_LABELS: Record<OtpPurpose, string> = {
  [OtpPurpose.SIGNUP]: 'signup verification',
  [OtpPurpose.RESET_PASSWORD]: 'password reset',
  [OtpPurpose.VERIFY_ACCOUNT]: 'account verification',
  [OtpPurpose.ADMIN_LOGIN]: 'admin portal verification',
};

export interface IssueOtpParams {
  userId: string | null;
  purpose: OtpPurpose;
  channel: OtpChannel;
  target: string;
  requestIp?: string | null;
}

export interface IssueOtpSummary {
  expiresInSeconds: number;
  cooldownSeconds: number;
}

export interface VerifyOtpParams {
  target: string;
  purpose: OtpPurpose;
  code: string;
  consume: boolean;
}

@Injectable()
export class OtpService {
  // Tracks reset probes for unknown accounts so IP limits still apply without storing dummy OTPs.
  private readonly unmatchedIpHits = new Map<string, number[]>();

  constructor(
    @InjectRepository(OtpCode)
    private readonly otpRepository: Repository<OtpCode>,
    private readonly emailService: EmailService,
    @Inject(SMS_PROVIDER)
    private readonly smsProvider: SmsProvider,
    private readonly configService: ConfigService,
  ) {}

  getExpiryMinutes(): number {
    const raw = Number(
      this.configService.get<string>(
        'OTP_EXPIRY_MINUTES',
        String(DEFAULT_OTP_EXPIRY_MINUTES),
      ),
    );
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : DEFAULT_OTP_EXPIRY_MINUTES;
  }

  getCooldownSeconds(): number {
    const raw = Number(
      this.configService.get<string>(
        'OTP_RESEND_COOLDOWN_SECONDS',
        String(DEFAULT_OTP_COOLDOWN_SECONDS),
      ),
    );
    if (!Number.isFinite(raw)) return DEFAULT_OTP_COOLDOWN_SECONDS;
    return Math.min(Math.max(Math.round(raw), 30), 60);
  }

  getMaxPerHour(): number {
    const raw = Number(
      this.configService.get<string>(
        'OTP_MAX_PER_HOUR',
        String(DEFAULT_OTP_MAX_PER_HOUR),
      ),
    );
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : DEFAULT_OTP_MAX_PER_HOUR;
  }

  async issueAndSendOtp(params: IssueOtpParams): Promise<IssueOtpSummary> {
    const expiryMinutes = this.getExpiryMinutes();
    const cooldownSeconds = this.getCooldownSeconds();
    const maxPerHour = this.getMaxPerHour();
    const now = Date.now();
    const oneHourAgo = new Date(now - 60 * 60 * 1000);

    await this.assertResendCooldown(params.target, params.purpose, cooldownSeconds, now);
    await this.assertHourlyLimits(params.target, params.userId, params.requestIp ?? null, oneHourAgo, maxPerHour);

    // Invalidate all prior active OTPs for this identifier + purpose.
    const invalidatedAt = new Date(now);
    await this.otpRepository.update(
      { target: params.target, purpose: params.purpose, used: false, usedAt: IsNull() },
      { used: true, usedAt: invalidatedAt },
    );

    const code = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(now + expiryMinutes * 60 * 1000);

    const record = await this.otpRepository.save(
      this.otpRepository.create({
        userId: params.userId,
        purpose: params.purpose,
        channel: params.channel,
        target: params.target,
        codeHash: this.hashOtpWithSalt(code),
        attempts: 0,
        expiresAt,
        used: false,
        usedAt: null,
        requestIp: params.requestIp ?? null,
      }),
    );

    const purposeLabel = PURPOSE_LABELS[params.purpose];
    try {
      if (params.channel === OtpChannel.EMAIL) {
        await this.emailService.sendOtpEmail({
          to: params.target,
          code,
          purposeLabel,
          expiresInMinutes: expiryMinutes,
        });
      } else {
        await this.smsProvider.sendOtp({
          to: params.target,
          code,
          purposeLabel,
          expiresInMinutes: expiryMinutes,
        });
      }
    } catch (err) {
      // Remove undelivered OTP rows so failed email/SMS transport does not burn cooldown or hourly quota.
      await this.otpRepository.delete({ id: record.id });
      throw err;
    }

    return {
      expiresInSeconds: expiryMinutes * 60,
      cooldownSeconds,
    };
  }

  /**
   * Applies the same per-IP hourly limit even when forgot-password identifier does not match a user,
   * preventing account enumeration via rate-limit behavior.
   */
  async enforceResetProbeRateLimit(requestIp: string | null): Promise<void> {
    if (!requestIp) return;
    const now = Date.now();
    const cooldownMs = this.getCooldownSeconds() * 1000;
    const oneHourMs = 60 * 60 * 1000;
    const maxPerHour = this.getMaxPerHour();

    const recentHits = (this.unmatchedIpHits.get(requestIp) ?? []).filter(
      (ts) => now - ts < oneHourMs,
    );

    const lastHit = recentHits[recentHits.length - 1];
    if (lastHit && now - lastHit < cooldownMs) {
      const waitSeconds = Math.ceil((cooldownMs - (now - lastHit)) / 1000);
      throw new HttpException(
        `Please wait ${waitSeconds} seconds before requesting another OTP.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const oneHourAgo = new Date(now - oneHourMs);
    const dbIpCount = await this.otpRepository.count({
      where: { requestIp, createdAt: MoreThanOrEqual(oneHourAgo) },
    });

    if (recentHits.length + dbIpCount >= maxPerHour) {
      throw new HttpException(
        'Too many OTP requests from this IP. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    recentHits.push(now);
    this.unmatchedIpHits.set(requestIp, recentHits);
  }

  async verifyOtp(params: VerifyOtpParams): Promise<OtpCode> {
    const otpRecord = await this.otpRepository.findOne({
      where: {
        target: params.target,
        purpose: params.purpose,
        used: false,
        usedAt: IsNull(),
      },
      order: { createdAt: 'DESC' },
    });

    if (!otpRecord) {
      throw new BadRequestException(
        'No active OTP found. Please request a new OTP.',
      );
    }

    const now = Date.now();
    if (otpRecord.expiresAt.getTime() < now) {
      otpRecord.used = true;
      otpRecord.usedAt = new Date(now);
      await this.otpRepository.save(otpRecord);
      throw new BadRequestException(
        'OTP has expired. Please request a new OTP.',
      );
    }

    if (otpRecord.attempts >= DEFAULT_OTP_MAX_ATTEMPTS) {
      otpRecord.used = true;
      otpRecord.usedAt = new Date(now);
      await this.otpRepository.save(otpRecord);
      throw new BadRequestException(
        'Too many invalid OTP attempts. Please request a new OTP.',
      );
    }

    if (!this.verifyOtpHash(params.code.trim(), otpRecord.codeHash)) {
      otpRecord.attempts += 1;
      const reachedLimit = otpRecord.attempts >= DEFAULT_OTP_MAX_ATTEMPTS;
      if (reachedLimit) {
        otpRecord.used = true;
        otpRecord.usedAt = new Date(now);
      }
      await this.otpRepository.save(otpRecord);

      if (reachedLimit) {
        throw new BadRequestException(
          'Too many invalid OTP attempts. This OTP has been invalidated—please request a new OTP.',
        );
      }

      const remaining = DEFAULT_OTP_MAX_ATTEMPTS - otpRecord.attempts;
      throw new BadRequestException(
        `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      );
    }

    if (params.consume) {
      otpRecord.used = true;
      otpRecord.usedAt = new Date(now);
      await this.otpRepository.save(otpRecord);
    }

    return otpRecord;
  }

  private async assertResendCooldown(
    target: string,
    purpose: OtpPurpose,
    cooldownSeconds: number,
    now: number,
  ): Promise<void> {
    const latest = await this.otpRepository.findOne({
      where: { target, purpose },
      order: { createdAt: 'DESC' },
    });

    if (!latest) return;

    const elapsedMs = now - latest.createdAt.getTime();
    const cooldownMs = cooldownSeconds * 1000;
    if (elapsedMs < cooldownMs) {
      const waitSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
      throw new HttpException(
        `Please wait ${waitSeconds} seconds before requesting another OTP.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async assertHourlyLimits(
    target: string,
    userId: string | null,
    requestIp: string | null,
    oneHourAgo: Date,
    maxPerHour: number,
  ): Promise<void> {
    const targetCount = await this.otpRepository.count({
      where: { target, createdAt: MoreThanOrEqual(oneHourAgo) },
    });
    if (targetCount >= maxPerHour) {
      throw new HttpException(
        'Hourly OTP limit reached (max 5 requests per hour). Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (userId) {
      const userCount = await this.otpRepository.count({
        where: { userId, createdAt: MoreThanOrEqual(oneHourAgo) },
      });
      if (userCount >= maxPerHour) {
        throw new HttpException(
          'Hourly OTP limit reached for this account (max 5 requests per hour). Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    if (requestIp) {
      const ipCount = await this.otpRepository.count({
        where: { requestIp, createdAt: MoreThanOrEqual(oneHourAgo) },
      });
      if (ipCount >= maxPerHour) {
        throw new HttpException(
          'Too many OTP requests from this network (max 5 per hour). Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }
  }

  private hashOtpWithSalt(otp: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const digest = crypto
      .createHash('sha256')
      .update(`${salt}:${otp}`)
      .digest('hex');
    return `${salt}:${digest}`;
  }

  private verifyOtpHash(otp: string, storedHash: string): boolean {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, expectedHex] = parts;
    if (!salt || !expectedHex) return false;

    const actualHex = crypto
      .createHash('sha256')
      .update(`${salt}:${otp}`)
      .digest('hex');
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const actualBuf = Buffer.from(actualHex, 'hex');

    return (
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf)
    );
  }
}
