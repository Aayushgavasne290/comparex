import { Controller, Get, Optional, Query, Req } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { ActivityService } from '../activity/activity.service';
import { tryExtractUserId } from '../activity/request-meta';
import { CompareLoansDto } from './dto/compare-loans.dto';
import { CompareLoansResponse, LoansService } from './loans.service';

@Controller('loans')
export class LoansController {
  constructor(
    private readonly loansService: LoansService,
    @Optional() private readonly activityService?: ActivityService,
    @Optional() private readonly jwtService?: JwtService,
  ) {}

  @Get('compare')
  async compareLoans(
    @Query() query: CompareLoansDto,
    @Req() req?: Request,
  ): Promise<CompareLoansResponse> {
    const result = await this.loansService.compareLoans(query);
    if (this.activityService) {
      const userId = await tryExtractUserId(req, this.jwtService);
      void this.activityService
        .recordComparison({
          userId,
          toolType: 'LOAN',
          summary: `${query.loanType} loan · ₹${Math.round(query.amount)} · ${query.tenureMonths}m`,
        })
        .catch(() => undefined);
    }
    return result;
  }
}
