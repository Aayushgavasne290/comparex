import { Controller, Get, Query } from '@nestjs/common';
import { CompareLoansDto } from './dto/compare-loans.dto';
import { CompareLoansResponse, LoansService } from './loans.service';

@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Get('compare')
  compareLoans(@Query() query: CompareLoansDto): Promise<CompareLoansResponse> {
    return this.loansService.compareLoans(query);
  }
}
