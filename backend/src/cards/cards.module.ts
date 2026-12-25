import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bank } from '../banks/bank.entity';
import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';
import { CreditCard } from './credit-card.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Bank, CreditCard])],
  controllers: [CardsController],
  providers: [CardsService],
  exports: [CardsService],
})
export class CardsModule {}
