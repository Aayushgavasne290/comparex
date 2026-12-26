import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailService } from './email.service';
import { SMS_PROVIDER } from './sms.provider';
import { TwilioSmsProvider } from './twilio-sms.provider';

@Module({
  imports: [ConfigModule],
  providers: [
    EmailService,
    TwilioSmsProvider,
    {
      provide: SMS_PROVIDER,
      useExisting: TwilioSmsProvider,
    },
  ],
  exports: [EmailService, SMS_PROVIDER],
})
export class NotificationsModule {}
