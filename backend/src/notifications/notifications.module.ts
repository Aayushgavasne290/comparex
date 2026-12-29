import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailService } from './email.service';
import { FirebaseAuthService } from './firebase-auth.service';

@Module({
  imports: [ConfigModule],
  providers: [EmailService, FirebaseAuthService],
  exports: [EmailService, FirebaseAuthService],
})
export class NotificationsModule {}
