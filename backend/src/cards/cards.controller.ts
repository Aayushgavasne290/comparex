import { Controller, Get, Optional, Query, Req } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { ActivityService } from '../activity/activity.service';
import { tryExtractUserId } from '../activity/request-meta';
import { CardsService, CompareCardsResponse } from './cards.service';
import { CompareCardsDto } from './dto/compare-cards.dto';

@Controller('cards')
export class CardsController {
  constructor(
    private readonly cardsService: CardsService,
    @Optional() private readonly activityService?: ActivityService,
    @Optional() private readonly jwtService?: JwtService,
  ) {}

  @Get('compare')
  async compareCards(
    @Query() query: CompareCardsDto,
    @Req() req?: Request,
  ): Promise<CompareCardsResponse> {
    const result = await this.cardsService.compareCards(query);
    if (this.activityService) {
      const userId = await tryExtractUserId(req, this.jwtService);
      void this.activityService
        .recordComparison({
          userId,
          toolType: 'CARD',
          summary: `Cards · ₹${Math.round(result.monthlySpend)}/mo spend`,
        })
        .catch(() => undefined);
    }
    return result;
  }
}
