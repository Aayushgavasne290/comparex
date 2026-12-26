import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
} from '../announcements/dto/announcement.dto';
import { AdminService, ExportableTable } from './admin.service';
import { AuditLogService } from './audit-log.service';
import {
  AdminUsersQueryDto,
  SaveBankDto,
  SaveCreditCardDto,
  SaveFdProductDto,
  SaveLoanProductDto,
  UpdateUserBlockDto,
  UpdateUserRoleDto,
} from './dto/admin-data.dto';
import {
  AdminAuthenticatedRequest,
  AdminGuard,
} from './guards/admin.guard';

@Controller('api/admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('users')
  listUsers(@Query() query: AdminUsersQueryDto) {
    return this.adminService.listUsers(query);
  }

  @Patch('users/:id/block')
  setUserBlocked(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserBlockDto,
  ) {
    return this.adminService.setUserBlocked(
      req.user,
      id,
      dto.blocked,
      this.extractIp(req),
    );
  }

  @Patch('users/:id/role')
  setUserRole(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.adminService.setUserRole(
      req.user,
      id,
      dto.role,
      this.extractIp(req),
    );
  }

  @Delete('users/:id')
  deleteUser(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.deleteUser(req.user, id, this.extractIp(req));
  }

  @Get('banks')
  listBanks() {
    return this.adminService.listBanks();
  }

  @Post('banks')
  createBank(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: SaveBankDto,
  ) {
    return this.adminService.createBank(req.user, dto, this.extractIp(req));
  }

  @Patch('banks/:id')
  updateBank(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveBankDto,
  ) {
    return this.adminService.updateBank(
      req.user,
      id,
      dto,
      this.extractIp(req),
    );
  }

  @Delete('banks/:id')
  deactivateBank(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.deactivateBank(req.user, id, this.extractIp(req));
  }

  @Get('fd-products')
  listFdProducts() {
    return this.adminService.listFdProducts();
  }

  @Post('fd-products')
  createFdProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: SaveFdProductDto,
  ) {
    return this.adminService.createFdProduct(
      req.user,
      dto,
      this.extractIp(req),
    );
  }

  @Patch('fd-products/:id')
  updateFdProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveFdProductDto,
  ) {
    return this.adminService.updateFdProduct(
      req.user,
      id,
      dto,
      this.extractIp(req),
    );
  }

  @Delete('fd-products/:id')
  deactivateFdProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.deactivateFdProduct(
      req.user,
      id,
      this.extractIp(req),
    );
  }

  @Get('loan-products')
  listLoanProducts() {
    return this.adminService.listLoanProducts();
  }

  @Post('loan-products')
  createLoanProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: SaveLoanProductDto,
  ) {
    return this.adminService.createLoanProduct(
      req.user,
      dto,
      this.extractIp(req),
    );
  }

  @Patch('loan-products/:id')
  updateLoanProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveLoanProductDto,
  ) {
    return this.adminService.updateLoanProduct(
      req.user,
      id,
      dto,
      this.extractIp(req),
    );
  }

  @Delete('loan-products/:id')
  deactivateLoanProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.deactivateLoanProduct(
      req.user,
      id,
      this.extractIp(req),
    );
  }

  @Get('cards')
  listCards() {
    return this.adminService.listCards();
  }

  @Post('cards')
  createCard(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: SaveCreditCardDto,
  ) {
    return this.adminService.createCard(req.user, dto, this.extractIp(req));
  }

  @Patch('cards/:id')
  updateCard(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveCreditCardDto,
  ) {
    return this.adminService.updateCard(
      req.user,
      id,
      dto,
      this.extractIp(req),
    );
  }

  @Delete('cards/:id')
  deactivateCard(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.deactivateCard(req.user, id, this.extractIp(req));
  }

  @Get('announcements')
  listAnnouncements() {
    return this.adminService.listAnnouncements();
  }

  @Post('announcements')
  createAnnouncement(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: CreateAnnouncementDto,
  ) {
    return this.adminService.createAnnouncement(
      req.user,
      dto,
      this.extractIp(req),
    );
  }

  @Patch('announcements/:id')
  updateAnnouncement(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAnnouncementDto,
  ) {
    return this.adminService.updateAnnouncement(
      req.user,
      id,
      dto,
      this.extractIp(req),
    );
  }

  @Delete('announcements/:id')
  deleteAnnouncement(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.deleteAnnouncement(
      req.user,
      id,
      this.extractIp(req),
    );
  }

  @Get('audit-logs')
  listAuditLogs(
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.auditLogService.findRecent(limit ?? 100);
  }

  @Get('export/:table')
  async exportCsv(
    @Param('table') table: ExportableTable,
    @Res() res: Response,
  ): Promise<void> {
    const { filename, csv } = await this.adminService.exportTableCsv(table);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }

  private extractIp(req: Request): string | null {
    const forwarded = req.headers['x-forwarded-for'];
    const raw = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
        ? forwarded.split(',')[0]
        : req.ip;
    return raw ? raw.trim().slice(0, 64) : null;
  }
}
