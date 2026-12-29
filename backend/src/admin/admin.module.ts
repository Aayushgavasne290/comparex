import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from '../activity/activity.module';
import { Announcement } from '../announcements/announcement.entity';
import { AnnouncementsModule } from '../announcements/announcements.module';
import { AuthModule } from '../auth/auth.module';
import { OtpCode } from '../auth/otp-code.entity';
import { Bank } from '../banks/bank.entity';
import { CreditCard } from '../cards/credit-card.entity';
import { FdProduct } from '../fd/fd-product.entity';
import { HomeModule } from '../home/home.module';
import { SiteSetting } from '../home/site-setting.entity';
import { LoanProduct } from '../loans/loan-product.entity';
import { User } from '../users/user.entity';
import { UsersModule } from '../users/users.module';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';
import { AdminLoginAttempt } from './admin-login-attempt.entity';
import { AdminSecurityMiddleware } from './admin-security.middleware';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AuditLog } from './audit-log.entity';
import { AuditLogService } from './audit-log.service';
import { AdminGuard } from './guards/admin.guard';

@Module({
  imports: [
    ConfigModule,
    ActivityModule,
    UsersModule,
    AuthModule,
    AnnouncementsModule,
    HomeModule,
    TypeOrmModule.forFeature([
      User,
      OtpCode,
      Bank,
      FdProduct,
      LoanProduct,
      CreditCard,
      Announcement,
      AuditLog,
      AdminLoginAttempt,
      SiteSetting,
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '30m' },
      }),
    }),
  ],
  controllers: [AdminAuthController, AdminController],
  providers: [AdminAuthService, AdminService, AuditLogService, AdminGuard],
  exports: [AdminAuthService, AdminService, AuditLogService, AdminGuard],
})
export class AdminModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(AdminSecurityMiddleware)
      .forRoutes(AdminAuthController, AdminController);
  }
}
