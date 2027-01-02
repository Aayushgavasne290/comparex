import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { buildOtpEmailHtml, EmailService } from './email.service';
import { FirebaseAuthService } from './firebase-auth.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

const mockVerifyIdToken = jest.fn();
const mockGetApps = jest.fn().mockReturnValue([]);
const mockInitializeApp = jest.fn().mockReturnValue({ name: 'comparex-phone-auth' });
const mockCert = jest.fn((value: unknown) => value);

jest.mock('firebase-admin/app', () => ({
  getApps: () => mockGetApps(),
  initializeApp: (...args: unknown[]) => mockInitializeApp(...args),
  cert: (value: unknown) => mockCert(value),
}));

jest.mock('firebase-admin/auth', () => ({
  getAuth: jest.fn(() => ({
    verifyIdToken: (...args: unknown[]) => mockVerifyIdToken(...args),
  })),
}));

describe('Notifications (EmailService & FirebaseAuthService)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetApps.mockReturnValue([]);
  });

  describe('EmailService', () => {
    it('builds HTML email template with CompareX name, OTP, expiry, and ignore note', () => {
      const html = buildOtpEmailHtml({
        to: 'user@gmail.com',
        code: '482913',
        purposeLabel: 'account signup',
        expiresInMinutes: 5,
      });

      expect(html).toContain('Compare');
      expect(html).toContain('482913');
      expect(html).toContain('5 minutes');
      expect(html.toLowerCase()).toContain('ignore this email');
    });

    it('sends OTP email via Nodemailer SMTP config', async () => {
      const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'msg-1' });
      (nodemailer.createTransport as jest.Mock).mockReturnValue({
        sendMail: mockSendMail,
      });

      const config = {
        get: jest.fn((key: string, fallback?: string) => {
          const map: Record<string, string> = {
            SMTP_HOST: 'smtp.gmail.com',
            SMTP_PORT: '587',
            SMTP_USER: 'comparex.app@gmail.com',
            SMTP_PASS: 'app-password-only',
            MAIL_FROM: 'CompareX <comparex.app@gmail.com>',
          };
          return map[key] ?? fallback;
        }),
      } as unknown as ConfigService;

      const emailService = new EmailService(config);
      await emailService.sendOtpEmail({
        to: 'test@gmail.com',
        code: '123456',
        purposeLabel: 'password reset',
        expiresInMinutes: 5,
      });

      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
          user: 'comparex.app@gmail.com',
          pass: 'app-password-only',
        },
      });
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'CompareX <comparex.app@gmail.com>',
          to: 'test@gmail.com',
          html: expect.stringContaining('123456'),
        }),
      );
    });

    it('normalizes unbracketed MAIL_FROM format into valid RFC 5322 sender header', async () => {
      const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'msg-2' });
      (nodemailer.createTransport as jest.Mock).mockReturnValue({
        sendMail: mockSendMail,
      });

      const config = {
        get: jest.fn((key: string, fallback?: string) => {
          const map: Record<string, string> = {
            SMTP_HOST: 'smtp.gmail.com',
            SMTP_PORT: '587',
            SMTP_USER: 'comparex.app@gmail.com',
            SMTP_PASS: 'app-password-only',
            MAIL_FROM: 'CompareX comparex.app@gmail.com',
          };
          return map[key] ?? fallback;
        }),
      } as unknown as ConfigService;

      const emailService = new EmailService(config);
      await emailService.sendOtpEmail({
        to: 'test@gmail.com',
        code: '654321',
        purposeLabel: 'account signup',
        expiresInMinutes: 5,
      });

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'CompareX <comparex.app@gmail.com>',
        }),
      );
    });
  });

  describe('FirebaseAuthService', () => {
    it('reports unconfigured and throws ServiceUnavailableException when FIREBASE_PROJECT_ID is missing', async () => {
      const config = {
        get: jest.fn().mockReturnValue(undefined),
      } as unknown as ConfigService;

      const service = new FirebaseAuthService(config);
      expect(service.isConfigured()).toBe(false);

      await expect(
        service.verifyPhoneIdToken('some-token', '+919876543210'),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('verifies Firebase Phone ID token and checks expected phone number', async () => {
      const nowSec = Math.floor(Date.now() / 1000);
      mockVerifyIdToken.mockResolvedValue({
        uid: 'firebase-uid-1',
        phone_number: '+919876543210',
        auth_time: nowSec - 10,
      });

      const config = {
        get: jest.fn((key: string) => {
          if (key === 'FIREBASE_PROJECT_ID') return 'comparex-demo';
          return undefined;
        }),
      } as unknown as ConfigService;

      const service = new FirebaseAuthService(config);
      expect(service.isConfigured()).toBe(true);

      const verified = await service.verifyPhoneIdToken(
        'valid-firebase-id-token',
        '+919876543210',
      );
      expect(verified).toBe('+919876543210');
      expect(mockVerifyIdToken).toHaveBeenCalledWith(
        'valid-firebase-id-token',
        true,
      );
    });

    it('rejects mismatched phone numbers or expired verification sessions', async () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const config = {
        get: jest.fn((key: string) =>
          key === 'FIREBASE_PROJECT_ID' ? 'comparex-demo' : undefined,
        ),
      } as unknown as ConfigService;
      const service = new FirebaseAuthService(config);

      mockVerifyIdToken.mockResolvedValue({
        uid: 'firebase-uid-2',
        phone_number: '+919999900000',
        auth_time: nowSec - 5,
      });
      await expect(
        service.verifyPhoneIdToken('token-mismatch', '+919876543210'),
      ).rejects.toThrow(BadRequestException);

      mockVerifyIdToken.mockResolvedValue({
        uid: 'firebase-uid-2',
        phone_number: '+919876543210',
        auth_time: nowSec - 3600,
      });
      await expect(
        service.verifyPhoneIdToken('token-stale', '+919876543210'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
