import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { EmailService, parseSenderIdentity } from './email.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

function buildConfig(values: Record<string, string | undefined>): ConfigService {
  return {
    get: (key: string, defaultValue?: string) => values[key] ?? defaultValue,
  } as unknown as ConfigService;
}

describe('EmailService', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('parses sender display name and email accurately', () => {
    expect(
      parseSenderIdentity('CompareX <team@example.com>', 'fallback@example.com'),
    ).toEqual({ name: 'CompareX', email: 'team@example.com' });

    expect(
      parseSenderIdentity('CompareX Alerts alerts@example.com', 'fallback@example.com'),
    ).toEqual({ name: 'CompareX Alerts', email: 'alerts@example.com' });

    expect(parseSenderIdentity(undefined, 'fallback@example.com')).toEqual({
      name: 'CompareX',
      email: 'fallback@example.com',
    });
  });

  it('sends email via Brevo HTTPS API when BREVO_API_KEY is set', async () => {
    const mockFetch = jest.fn().mockResolvedValue({ ok: true, status: 201 });
    global.fetch = mockFetch as unknown as typeof fetch;

    const service = new EmailService(
      buildConfig({
        BREVO_API_KEY: 'test-brevo-key',
        MAIL_FROM: 'CompareX <sender@example.com>',
      }),
    );

    await service.sendOtpEmail({
      to: 'admin@example.com',
      code: '123456',
      purposeLabel: 'Admin Login',
      expiresInMinutes: 5,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.method).toBe('POST');
    expect(init.headers['api-key']).toBe('test-brevo-key');
    const body = JSON.parse(init.body);
    expect(body.sender).toEqual({ name: 'CompareX', email: 'sender@example.com' });
    expect(body.to).toEqual([{ email: 'admin@example.com' }]);
    expect(body.textContent).toContain('123456');
    expect(nodemailer.createTransport).not.toHaveBeenCalled();
  });

  it('throws ServiceUnavailableException when Brevo API returns non-ok status', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as unknown as typeof fetch;

    const service = new EmailService(
      buildConfig({
        BREVO_API_KEY: 'bad-key',
        MAIL_FROM: 'sender@example.com',
      }),
    );

    await expect(
      service.sendOtpEmail({
        to: 'admin@example.com',
        code: '654321',
        purposeLabel: 'Admin Login',
        expiresInMinutes: 5,
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('configures bounded SMTP timeouts when falling back to Nodemailer', async () => {
    const sendMail = jest.fn().mockResolvedValue({});
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });

    const service = new EmailService(
      buildConfig({
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_PORT: '587',
        SMTP_USER: 'sender@gmail.com',
        SMTP_PASS: 'app-pass',
        MAIL_FROM: 'sender@gmail.com',
      }),
    );

    await service.sendOtpEmail({
      to: 'admin@example.com',
      code: '222333',
      purposeLabel: 'Admin Login',
      expiresInMinutes: 5,
    });

    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      }),
    );
    expect(sendMail).toHaveBeenCalledTimes(1);
  });
});
