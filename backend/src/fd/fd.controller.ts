import { Controller, Get } from '@nestjs/common';
import { FdInstitutionsResponse, FdService } from './fd.service';

@Controller('fd')
export class FdController {
  constructor(private readonly fdService: FdService) {}

  @Get('institutions')
  getInstitutions(): Promise<FdInstitutionsResponse> {
    return this.fdService.getActiveInstitutions();
  }
}
