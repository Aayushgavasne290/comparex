import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from '../activity/activity.module';
import { AuthModule } from '../auth/auth.module';
import { Bank } from '../banks/bank.entity';
import { FdProduct } from './fd-product.entity';
import { FdController } from './fd.controller';
import { FdService } from './fd.service';

@Module({
  imports: [TypeOrmModule.forFeature([FdProduct, Bank]), ActivityModule, AuthModule],
  controllers: [FdController],
  providers: [FdService],
  exports: [FdService],
})
export class FdModule {}
