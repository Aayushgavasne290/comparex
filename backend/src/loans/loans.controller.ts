import { Controller, Get, Query } from '@nestjs/common';
import { CompareLoansDto } from './dto/compare-loans.dto';
import { LoanCompareResponse, LoansService } from './loans.service';

@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Get('compare')
  compare(@Query() query: CompareLoansDto): Promise<LoanCompareResponse> {
    return this.loansService.compare(query);
  }
}
