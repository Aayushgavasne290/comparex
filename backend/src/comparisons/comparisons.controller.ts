import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../auth/guards/jwt-auth.guard';
import {
  ComparisonsService,
  PublicSharedComparison,
} from './comparisons.service';
import { SaveComparisonDto } from './dto/save-comparison.dto';
import { SavedComparison } from './saved-comparison.entity';

@Controller('comparisons')
export class ComparisonsController {
  constructor(private readonly comparisonsService: ComparisonsService) {}

  @Get('shared/:shareToken')
  async getSharedComparison(
    @Param('shareToken') shareToken: string,
  ): Promise<PublicSharedComparison> {
    return this.comparisonsService.getByShareToken(shareToken);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async listMine(@Req() req: AuthenticatedRequest): Promise<SavedComparison[]> {
    return this.comparisonsService.listForUser(req.user.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async saveComparison(
    @Req() req: AuthenticatedRequest,
    @Body() dto: SaveComparisonDto,
  ): Promise<SavedComparison> {
    return this.comparisonsService.create(req.user, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteComparison(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<{ deleted: boolean }> {
    return this.comparisonsService.deleteForUser(req.user.id, id);
  }
}
