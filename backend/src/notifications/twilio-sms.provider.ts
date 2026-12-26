import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import twilio = require('twilio');
import { SendSmsOtpPayload, SmsProvider } from './sms.provider';

const E164_PHONE_REGEX = /^\+[1-9]\d{9,14}$/;

@Injectable()
export class TwilioSmsProvider implements SmsProvider {
  private readonly logger = new Logger(TwilioSmsProvider.name);

  constructor(private readonly configService: ConfigService) {}

  async sendOtp(payload: SendSmsOtpPayload): Promise<void> {
    if (!E164_PHONE_REGEX.test(payload.to)) {
      throw new BadRequestException(
        'Phone number must be in E.164 format (e.g. +919876543210)',
      );
    }

    const smsEnabledRaw = this.configService.get<string>('SMS_ENABLED', 'false');
    if (smsEnabledRaw.trim().toLowerCase() === 'false') {
      this.logger.log('SMS skipped');
      return;
    }

    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID')?.trim();
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN')?.trim();
    const fromPhone = this.configService.get<string>('TWILIO_PHONE_NUMBER')?.trim();
    const verifyServiceSid = this.configService
      .get<string>('TWILIO_VERIFY_SERVICE_SID')
      ?.trim();

    if (!accountSid || !authToken || (!fromPhone && !verifyServiceSid)) {
      throw new ServiceUnavailableException(
        'SMS delivery is not configured. Set Twilio credentials or disable with SMS_ENABLED=false.',
      );
    }

    const client = twilio(accountSid, authToken);
    const body = `CompareX: Your ${payload.purposeLabel} OTP is ${payload.code}. Valid for ${payload.expiresInMinutes} minutes. Ignore this message if you did not request it.`;

    try {
      if (fromPhone) {
        await client.messages.create({
          to: payload.to,
          from: fromPhone,
          body,
        });
        return;
      }

      // Fallback when only a Twilio Verify Service SID is configured.
      await client.verify.v2
        .services(verifyServiceSid!)
        .verifications.create({
          to: payload.to,
          channel: 'sms',
          customCode: payload.code,
        });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown Twilio error';
      this.logger.error(`Failed to dispatch SMS via Twilio: ${errorMessage}`);
      throw new ServiceUnavailableException(
        'Unable to send SMS OTP right now. Please try again later.',
      );
    }
  }
}
