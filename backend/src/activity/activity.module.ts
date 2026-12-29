import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityService } from './activity.service';
import { ComparisonActivity } from './comparison-activity.entity';
import { LoginActivity } from './login-activity.entity';

@Module({
  imports: [TypeOrmModule.forFeature([LoginActivity, ComparisonActivity])],
  providers: [ActivityService],
  exports: [ActivityService, TypeOrmModule],
})
export class ActivityModule {}
