import { BadRequestException, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { EmailService } from '../notifications/email.service';
import { OtpChannel, OtpCode, OtpPurpose } from './otp-code.entity';
import { OtpService } from './otp.service';

describe('OtpService', () => {
  let otpService: OtpService;
  let storedRows: OtpCode[];
  let otpRepo: {
    findOne: jest.Mock;
    count: jest.Mock;
    update: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    delete: jest.Mock;
  };
  let emailService: jest.Mocked<EmailService>;

  function hashForTest(otp: string, salt = 'aabbccddeeff00112233445566778899'): string {
    const digest = crypto.createHash('sha256').update(`${salt}:${otp}`).digest('hex');
    return `${salt}:${digest}`;
  }

  beforeEach(() => {
    storedRows = [];

    otpRepo = {
      findOne: jest.fn(async ({ where }) => {
        const matches = storedRows.filter((row) => {
          if (where.target && row.target !== where.target) return false;
          if (where.purpose && row.purpose !== where.purpose) return false;
          if (where.used !== undefined && row.used !== where.used) return false;
          if (where.usedAt && row.usedAt !== null) return false;
          return true;
        });
        matches.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        return matches[0] ?? null;
      }),
      count: jest.fn(async ({ where }) => {
        return storedRows.filter((row) => {
          if (where.target && row.target !== where.target) return false;
          if (where.userId && row.userId !== where.userId) return false;
          if (where.requestIp && row.requestIp !== where.requestIp) return false;
          if (where.createdAt && row.createdAt.getTime() < where.createdAt.value.getTime()) {
            return false;
          }
          return true;
        }).length;
      }),
      update: jest.fn(async (criteria, patch) => {
        for (const row of storedRows) {
          if (
            row.target === criteria.target &&
            row.purpose === criteria.purpose &&
            row.used === false &&
            row.usedAt === null
          ) {
            row.used = patch.used;
            row.usedAt = patch.usedAt;
          }
        }
      }),
      create: jest.fn((data) => ({
        id: `otp-${storedRows.length + 1}`,
        createdAt: new Date(),
        ...data,
      })),
      save: jest.fn(async (entity) => {
        const idx = storedRows.findIndex((r) => r.id === entity.id);
        if (idx >= 0) {
          storedRows[idx] = entity;
        } else {
          storedRows.push(entity);
        }
        return entity;
      }),
      delete: jest.fn(async (criteria: { id?: string }) => {
        if (criteria.id) {
          storedRows = storedRows.filter((r) => r.id !== criteria.id);
        }
      }),
    };

    emailService = {
      sendOtpEmail: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<EmailService>;

    const config = {
      get: jest.fn((_k: string, fallback?: string) => fallback),
    } as unknown as ConfigService;

    otpService = new OtpService(
      otpRepo as never,
      emailService,
      config,
    );
  });

  it('stores salted hash instead of plaintext OTP, sends email, and invalidates older codes on reissue', async () => {
    await otpService.issueAndSendOtp({
      userId: null,
      purpose: OtpPurpose.SIGNUP,
      channel: OtpChannel.EMAIL,
      target: 'user@gmail.com',
      requestIp: '10.0.0.1',
    });

    expect(emailService.sendOtpEmail).toHaveBeenCalledTimes(1);
    const sentCode = emailService.sendOtpEmail.mock.calls[0][0].code;
    expect(sentCode).toMatch(/^\d{6}$/);
    expect(storedRows).toHaveLength(1);
    expect(storedRows[0].codeHash).not.toContain(sentCode);
    expect(storedRows[0].codeHash.split(':')).toHaveLength(2);
    expect(storedRows[0].used).toBe(false);

    // Move first record outside 45s cooldown and reissue.
    storedRows[0].createdAt = new Date(Date.now() - 50_000);

    await otpService.issueAndSendOtp({
      userId: null,
      purpose: OtpPurpose.SIGNUP,
      channel: OtpChannel.EMAIL,
      target: 'user@gmail.com',
      requestIp: '10.0.0.1',
    });

    expect(storedRows[0].used).toBe(true);
    expect(storedRows[0].usedAt).not.toBeNull();
    expect(storedRows[1].used).toBe(false);
  });

  it('enforces resend cooldown of 45 seconds', async () => {
    await otpService.issueAndSendOtp({
      userId: null,
      purpose: OtpPurpose.SIGNUP,
      channel: OtpChannel.EMAIL,
      target: 'cooldown@gmail.com',
      requestIp: '10.0.0.2',
    });

    expect(emailService.sendOtpEmail).toHaveBeenCalledTimes(1);

    await expect(
      otpService.issueAndSendOtp({
        userId: null,
        purpose: OtpPurpose.SIGNUP,
        channel: OtpChannel.EMAIL,
        target: 'cooldown@gmail.com',
        requestIp: '10.0.0.2',
      }),
    ).rejects.toThrow(/Please wait \d+ seconds/);
  });

  it('enforces max 5 OTP requests per hour per IP/target', async () => {
    for (let i = 0; i < 5; i += 1) {
      storedRows.push({
        id: `old-${i}`,
        userId: null,
        purpose: OtpPurpose.SIGNUP,
        channel: OtpChannel.EMAIL,
        target: `person${i}@gmail.com`,
        codeHash: hashForTest('123456'),
        attempts: 0,
        expiresAt: new Date(Date.now() + 60_000),
        used: false,
        usedAt: null,
        requestIp: '10.0.0.9',
        createdAt: new Date(Date.now() - 120_000),
      });
    }

    await expect(
      otpService.issueAndSendOtp({
        userId: null,
        purpose: OtpPurpose.SIGNUP,
        channel: OtpChannel.EMAIL,
        target: 'new@gmail.com',
        requestIp: '10.0.0.9',
      }),
    ).rejects.toThrow(HttpException);
  });

  it('invalidates OTP after 5 wrong attempts and rejects expired OTPs', async () => {
    storedRows.push({
      id: 'otp-attempts',
      userId: 'u-1',
      purpose: OtpPurpose.RESET_PASSWORD,
      channel: OtpChannel.EMAIL,
      target: 'user@gmail.com',
      codeHash: hashForTest('654321'),
      attempts: 0,
      expiresAt: new Date(Date.now() + 5 * 60_000),
      used: false,
      usedAt: null,
      requestIp: '10.0.0.1',
      createdAt: new Date(),
    });

    for (let i = 0; i < 5; i += 1) {
      await expect(
        otpService.verifyOtp({
          target: 'user@gmail.com',
          purpose: OtpPurpose.RESET_PASSWORD,
          code: '000000',
          consume: false,
        }),
      ).rejects.toThrow(BadRequestException);
    }

    expect(storedRows[0].attempts).toBe(5);
    expect(storedRows[0].used).toBe(true);

    // Even the real code now fails because the OTP was invalidated on the 5th wrong guess.
    await expect(
      otpService.verifyOtp({
        target: 'user@gmail.com',
        purpose: OtpPurpose.RESET_PASSWORD,
        code: '654321',
        consume: true,
      }),
    ).rejects.toThrow(BadRequestException);

    // Expired OTP test.
    storedRows.push({
      id: 'otp-expired',
      userId: 'u-1',
      purpose: OtpPurpose.SIGNUP,
      channel: OtpChannel.EMAIL,
      target: 'expired@gmail.com',
      codeHash: hashForTest('112233'),
      attempts: 0,
      expiresAt: new Date(Date.now() - 1000),
      used: false,
      usedAt: null,
      requestIp: '10.0.0.1',
      createdAt: new Date(Date.now() - 310_000),
    });

    await expect(
      otpService.verifyOtp({
        target: 'expired@gmail.com',
        purpose: OtpPurpose.SIGNUP,
        code: '112233',
        consume: true,
      }),
    ).rejects.toThrow('OTP has expired');
  });

  it('marks OTP used after consume=true so it cannot be reused', async () => {
    storedRows.push({
      id: 'otp-once',
      userId: 'u-1',
      purpose: OtpPurpose.VERIFY_ACCOUNT,
      channel: OtpChannel.PHONE,
      target: '+919876543210',
      codeHash: hashForTest('778899'),
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
      usedAt: null,
      requestIp: '10.0.0.1',
      createdAt: new Date(),
    });

    await otpService.verifyOtp({
      target: '+919876543210',
      purpose: OtpPurpose.VERIFY_ACCOUNT,
      code: '778899',
      consume: true,
    });

    expect(storedRows[0].used).toBe(true);
    await expect(
      otpService.verifyOtp({
        target: '+919876543210',
        purpose: OtpPurpose.VERIFY_ACCOUNT,
        code: '778899',
        consume: true,
      }),
    ).rejects.toThrow('No active OTP found');
  });

  it('removes undelivered OTP rows when email transport fails and rejects direct SMS channel calls', async () => {
    emailService.sendOtpEmail.mockRejectedValue(new Error('SMTP error'));

    await expect(
      otpService.issueAndSendOtp({
        userId: null,
        purpose: OtpPurpose.SIGNUP,
        channel: OtpChannel.EMAIL,
        target: 'fail@gmail.com',
        requestIp: '10.0.0.3',
      }),
    ).rejects.toThrow('SMTP error');

    expect(otpRepo.delete).toHaveBeenCalledWith({ id: 'otp-1' });
    expect(storedRows).toHaveLength(0);

    await expect(
      otpService.issueAndSendOtp({
        userId: null,
        purpose: OtpPurpose.SIGNUP,
        channel: OtpChannel.PHONE,
        target: '+919876543210',
        requestIp: '10.0.0.3',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
