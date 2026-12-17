import { Controller, Get, Query } from '@nestjs/common';
import { CompareFdDto } from './dto/compare-fd.dto';
import { FdCompareResponse, FdService } from './fd.service';

@Controller('fd')
export class FdController {
  constructor(private readonly fdService: FdService) {}

  @Get('compare')
  compare(@Query() query: CompareFdDto): Promise<FdCompareResponse> {
    return this.fdService.compare(query);
  }
}
