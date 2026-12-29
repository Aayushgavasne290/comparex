import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from '../activity/activity.module';
import { AuthModule } from '../auth/auth.module';
import { Bank } from '../banks/bank.entity';
import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';
import { CreditCard } from './credit-card.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Bank, CreditCard]), ActivityModule, AuthModule],
  controllers: [CardsController],
  providers: [CardsService],
  exports: [CardsService],
})
export class CardsModule {}
