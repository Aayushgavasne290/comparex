import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Optional,
  Post,
  Req,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { Request } from 'express';
import { ActivityService } from '../activity/activity.service';
import { tryExtractUserId } from '../activity/request-meta';
import { FdInstitutionsResponse, FdService } from './fd.service';

export class TrackFdComparisonDto {
  @IsNumber()
  @Min(1)
  principal: number;

  @IsInt()
  @Min(1)
  @Max(120)
  durationMonths: number;

  @IsOptional()
  @IsString()
  category?: string;
}

@Controller('fd')
export class FdController {
  constructor(
    private readonly fdService: FdService,
    @Optional() private readonly activityService?: ActivityService,
    @Optional() private readonly jwtService?: JwtService,
  ) {}

  @Get('institutions')
  getInstitutions(): Promise<FdInstitutionsResponse> {
    return this.fdService.getActiveInstitutions();
  }

  @Post('track')
  @HttpCode(HttpStatus.NO_CONTENT)
  async trackComparison(
    @Body() dto: TrackFdComparisonDto,
    @Req() req?: Request,
  ): Promise<void> {
    if (!this.activityService) return;
    const userId = await tryExtractUserId(req, this.jwtService);
    const cat = dto.category === 'SENIOR' ? 'Senior' : 'Regular';
    await this.activityService
      .recordComparison({
        userId,
        toolType: 'FD',
        summary: `FD · ₹${Math.round(dto.principal)} · ${dto.durationMonths}m (${cat})`,
      })
      .catch(() => undefined);
  }
}
