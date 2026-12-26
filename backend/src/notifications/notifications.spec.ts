import { ConfigService } from '@nestjs/config';
import { BadRequestException, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { buildOtpEmailHtml, EmailService } from './email.service';
import { TwilioSmsProvider } from './twilio-sms.provider';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

const mockMessagesCreate = jest.fn();
const mockVerifyCreate = jest.fn();
jest.mock('twilio', () =>
  jest.fn(() => ({
    messages: { create: mockMessagesCreate },
    verify: {
      v2: {
        services: jest.fn(() => ({
          verifications: { create: mockVerifyCreate },
        })),
      },
    },
  })),
);

describe('Notifications (EmailService & TwilioSmsProvider)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
  });

  describe('TwilioSmsProvider', () => {
    it('logs only "SMS skipped" without OTP when SMS_ENABLED=false', async () => {
      const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
      const config = {
        get: jest.fn((key: string, fallback?: string) => {
          if (key === 'SMS_ENABLED') return 'false';
          return fallback;
        }),
      } as unknown as ConfigService;

      const provider = new TwilioSmsProvider(config);
      await provider.sendOtp({
        to: '+919876543210',
        code: '987654',
        purposeLabel: 'signup',
        expiresInMinutes: 5,
      });

      expect(mockMessagesCreate).not.toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalledWith('SMS skipped');
      for (const call of logSpy.mock.calls) {
        expect(JSON.stringify(call)).not.toContain('987654');
      }
      logSpy.mockRestore();
    });

    it('rejects non-E.164 phone numbers', async () => {
      const config = {
        get: jest.fn().mockReturnValue('false'),
      } as unknown as ConfigService;

      const provider = new TwilioSmsProvider(config);
      await expect(
        provider.sendOtp({
          to: '9876543210',
          code: '112233',
          purposeLabel: 'signup',
          expiresInMinutes: 5,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('sends E.164 SMS via Twilio when SMS_ENABLED=true', async () => {
      mockMessagesCreate.mockResolvedValue({ sid: 'SM123' });
      const config = {
        get: jest.fn((key: string, fallback?: string) => {
          const map: Record<string, string> = {
            SMS_ENABLED: 'true',
            TWILIO_ACCOUNT_SID: 'AC00000000000000000000000000000000',
            TWILIO_AUTH_TOKEN: 'dummy-auth-token',
            TWILIO_PHONE_NUMBER: '+15005550006',
          };
          return map[key] ?? fallback;
        }),
      } as unknown as ConfigService;

      const provider = new TwilioSmsProvider(config);
      await provider.sendOtp({
        to: '+919876543210',
        code: '654321',
        purposeLabel: 'signup',
        expiresInMinutes: 5,
      });

      expect(mockMessagesCreate).toHaveBeenCalledWith({
        to: '+919876543210',
        from: '+15005550006',
        body: expect.stringContaining('654321'),
      });
    });
  });
});
