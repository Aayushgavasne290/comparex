import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bank } from '../banks/bank.entity';
import { FdProduct } from './fd-product.entity';
import { FdController } from './fd.controller';
import { FdService } from './fd.service';

@Module({
  imports: [TypeOrmModule.forFeature([FdProduct, Bank])],
  controllers: [FdController],
  providers: [FdService],
  exports: [FdService],
})
export class FdModule {}
