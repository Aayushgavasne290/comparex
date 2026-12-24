import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { HomeModule } from '../home/home.module';
import { UsersModule } from '../users/users.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [HomeModule, AuthModule, UsersModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
