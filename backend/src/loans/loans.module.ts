import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bank } from '../banks/bank.entity';
import { LoanProduct } from './loan-product.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Bank, LoanProduct])],
})
export class LoansModule {}
