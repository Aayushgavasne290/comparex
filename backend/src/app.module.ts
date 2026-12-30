import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from './activity/activity.module';
import { ComparisonActivity } from './activity/comparison-activity.entity';
import { LoginActivity } from './activity/login-activity.entity';
import { SiteSetting } from './home/site-setting.entity';
import { AiModule } from './ai/ai.module';
import { AdminLoginAttempt } from './admin/admin-login-attempt.entity';
import { AdminModule } from './admin/admin.module';
import { AuditLog } from './admin/audit-log.entity';
import { Announcement } from './announcements/announcement.entity';
import { AnnouncementsModule } from './announcements/announcements.module';
import { AuthModule } from './auth/auth.module';
import { OtpCode } from './auth/otp-code.entity';
import { Bank } from './banks/bank.entity';
import { CardsModule } from './cards/cards.module';
import { CreditCard } from './cards/credit-card.entity';
import { ComparisonsModule } from './comparisons/comparisons.module';
import { SavedComparison } from './comparisons/saved-comparison.entity';
import { FdProduct } from './fd/fd-product.entity';
import { FdModule } from './fd/fd.module';
import { HomeModule } from './home/home.module';
import { SiteAvailabilityMiddleware } from './home/site-availability.middleware';
import { LoanProduct } from './loans/loan-product.entity';
import { LoansModule } from './loans/loans.module';
import { User } from './users/user.entity';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    // Load environment variables from .env globally across all modules.
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Connect to PostgreSQL using TypeORM and .env configuration.
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: Number(configService.get<string>('DB_PORT', '5432')),
        username: configService.get<string>('DB_USER', 'postgres'),
        password: configService.get<string>('DB_PASS', 'postgres'),
        database: configService.get<string>('DB_NAME', 'comparex'),
        entities: [
          User,
          OtpCode,
          Bank,
          FdProduct,
          LoanProduct,
          CreditCard,
          Announcement,
          AuditLog,
          AdminLoginAttempt,
          LoginActivity,
          ComparisonActivity,
          SiteSetting,
          SavedComparison,
        ],
        synchronize: configService.get<string>('NODE_ENV') !== 'production',
      }),
    }),

    ActivityModule,
    UsersModule,
    AuthModule,
    AdminModule,
    HomeModule,
    FdModule,
    LoansModule,
    CardsModule,
    ComparisonsModule,
    AnnouncementsModule,
    AiModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(SiteAvailabilityMiddleware)
      .forRoutes('fd', 'loans', 'cards', 'ai');
  }
}
