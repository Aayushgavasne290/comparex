import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CardsModule } from '../cards/cards.module';
import { HomeModule } from '../home/home.module';
import { LoansModule } from '../loans/loans.module';
import { UsersModule } from '../users/users.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [HomeModule, LoansModule, CardsModule, AuthModule, UsersModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
