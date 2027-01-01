import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface SendOtpEmailPayload {
  to: string;
  code: string;
  purposeLabel: string;
  expiresInMinutes: number;
  actionUrl?: string;
  actionLabel?: string;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildOtpEmailHtml(payload: SendOtpEmailPayload): string {
  const safeActionUrl =
    payload.actionUrl && /^https?:\/\//i.test(payload.actionUrl)
      ? escapeHtmlAttr(payload.actionUrl)
      : null;
  const actionLabel = escapeHtmlAttr(
    payload.actionLabel || 'Open CompareX Password Reset',
  );
  const actionBlock = safeActionUrl
    ? `<div style="margin:0 0 20px;text-align:center;">
            <a href="${safeActionUrl}" style="display:inline-block;padding:12px 22px;background-color:#155eef;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;border-radius:10px;">
              ${actionLabel}
            </a>
          </div>
          <p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:#64748b;word-break:break-all;">
            Or open this link: <a href="${safeActionUrl}" style="color:#155eef;">${safeActionUrl}</a>
          </p>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CompareX Verification Code</title>
  </head>
  <body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="background-color:#0f172a;padding:22px 28px;">
          <span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">
            Compare<span style="color:#60a5fa;">X</span>
          </span>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <h1 style="margin:0 0 10px;font-size:18px;font-weight:700;color:#0f172a;">
            Your ${payload.purposeLabel} OTP
          </h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
            Use the one-time verification code below to complete your request on CompareX.
          </p>
          <div style="margin:0 0 20px;padding:16px 20px;background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;text-align:center;">
            <span style="font-family:'Courier New',Courier,monospace;font-size:30px;font-weight:700;letter-spacing:8px;color:#155eef;">
              ${payload.code}
            </span>
          </div>
          ${actionBlock}
          <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#334155;">
            This code expires in <strong>${payload.expiresInMinutes} minutes</strong> and can be used only once. Do not share it with anyone.
          </p>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
            If you did not request this, please ignore this email—no changes have been made to your account.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 28px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;">
          CompareX Financial Comparison Platform
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function normalizeMailFrom(
  rawFrom: string | undefined,
  fallbackUser: string,
): string {
  const trimmed = rawFrom?.trim();
  if (!trimmed) {
    return fallbackUser;
  }
  if (trimmed.includes('<') && trimmed.includes('>')) {
    return trimmed;
  }
  const trailingEmailMatch = trimmed.match(/^(.*\S)\s+([^\s@]+@[^\s@]+\.[^\s@]+)$/);
  if (trailingEmailMatch) {
    const displayName = trailingEmailMatch[1].replace(/^["']|["']$/g, '').trim();
    const emailAddress = trailingEmailMatch[2];
    return `${displayName} <${emailAddress}>`;
  }
  return trimmed;
}

export function parseSenderIdentity(
  rawFrom: string | undefined,
  fallbackUser: string,
): { name: string; email: string } {
  const normalized = normalizeMailFrom(rawFrom, fallbackUser).trim();
  const angleMatch = normalized.match(/^(.*)<([^>]+)>$/);
  if (angleMatch) {
    return {
      name: angleMatch[1].replace(/^["']|["']$/g, '').trim() || 'CompareX',
      email: angleMatch[2].trim(),
    };
  }
  return { name: 'CompareX', email: normalized };
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendOtpEmail(payload: SendOtpEmailPayload): Promise<void> {
    const subject = payload.actionUrl
      ? `CompareX: Your ${payload.purposeLabel} link & verification code`
      : `CompareX: Your ${payload.purposeLabel} verification code`;
    const actionLine =
      payload.actionUrl && /^https?:\/\//i.test(payload.actionUrl)
        ? `\nReset link: ${payload.actionUrl}\n`
        : '';
    const text = `CompareX\n\nYour ${payload.purposeLabel} OTP is: ${payload.code}${actionLine}\nThis code expires in ${payload.expiresInMinutes} minutes.\n\nIgnore this if it wasn't you.`;
    const html = buildOtpEmailHtml(payload);

    const smtpUser = this.configService.get<string>('SMTP_USER')?.trim() || '';
    const rawMailFrom = this.configService.get<string>('MAIL_FROM');
    const brevoApiKey = this.configService.get<string>('BREVO_API_KEY')?.trim();

    if (brevoApiKey) {
      await this.sendViaBrevo(
        brevoApiKey,
        parseSenderIdentity(rawMailFrom, smtpUser),
        payload.to,
        subject,
        text,
        html,
      );
      return;
    }

    const host = this.configService.get<string>('SMTP_HOST')?.trim();
    const port = Number(this.configService.get<string>('SMTP_PORT', '587'));
    const pass = this.configService.get<string>('SMTP_PASS')?.trim();
    const from = smtpUser ? normalizeMailFrom(rawMailFrom, smtpUser) : '';

    if (!host || !smtpUser || !pass || !from || !Number.isFinite(port)) {
      throw new ServiceUnavailableException(
        'Email delivery is not configured. Set BREVO_API_KEY with MAIL_FROM, or configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and MAIL_FROM.',
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: {
        user: smtpUser,
        pass,
      },
    });

    try {
      await transporter.sendMail({
        from,
        to: payload.to,
        subject,
        text,
        html,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown SMTP error';
      this.logger.error(`Failed to dispatch email via SMTP: ${errorMessage}`);
      throw new ServiceUnavailableException(
        'Unable to send verification email right now. Please try again later.',
      );
    }
  }

  private async sendViaBrevo(
    apiKey: string,
    sender: { name: string; email: string },
    to: string,
    subject: string,
    textContent: string,
    htmlContent: string,
  ): Promise<void> {
    if (!sender.email || !sender.email.includes('@')) {
      throw new ServiceUnavailableException(
        'Email sender is not configured. Set MAIL_FROM to a verified sender address.',
      );
    }

    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender,
          to: [{ email: to }],
          subject,
          textContent,
          htmlContent,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        this.logger.error(
          `Failed to dispatch email via Brevo API (status ${response.status}).`,
        );
        throw new ServiceUnavailableException(
          'Unable to send verification email right now. Please try again later.',
        );
      }
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown Brevo API error';
      this.logger.error(
        `Failed to dispatch email via Brevo API: ${errorMessage}`,
      );
      throw new ServiceUnavailableException(
        'Unable to send verification email right now. Please try again later.',
      );
    }
  }
}
