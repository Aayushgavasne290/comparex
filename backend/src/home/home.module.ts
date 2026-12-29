import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bank } from '../banks/bank.entity';
import { FdProduct } from '../fd/fd-product.entity';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';
import { SiteSetting } from './site-setting.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Bank, FdProduct, SiteSetting])],
  controllers: [HomeController],
  providers: [HomeService],
  exports: [HomeService],
})
export class HomeModule {}
