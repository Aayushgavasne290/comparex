import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AiService, AiStatusResponse, AskAiResponse } from './ai.service';
import { AskAiDto } from './dto/ask-ai.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('status')
  getStatus(): Promise<AiStatusResponse> {
    return this.aiService.getStatus();
  }

  @Post('ask')
  @UseGuards(JwtAuthGuard)
  ask(@Body() dto: AskAiDto): Promise<AskAiResponse> {
    return this.aiService.ask(dto);
  }
}
