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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
} from '../announcements/dto/announcement.dto';
import { AdminService, ExportableTable } from './admin.service';
import { AuditLogService } from './audit-log.service';
import {
  AdminUsersQueryDto,
  BulkUpdateBankRatesDto,
  LoginActivityQueryDto,
  RateCsvImportDto,
  SaveBankDto,
  SaveCreditCardDto,
  SaveFdProductDto,
  SaveLoanProductDto,
  UpdateHomeVerifiedTextDto,
  UpdateSiteContentDto,
  UpdateSiteVisibilityDto,
  UpdateUserBlockDto,
  UpdateUserRoleDto,
} from './dto/admin-data.dto';
import {
  AdminAuthenticatedRequest,
  AdminGuard,
} from './guards/admin.guard';
import {
  MAX_IMAGE_UPLOAD_BYTES,
  UploadedBinaryFile,
} from './image-upload.util';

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

  @Get('analytics')
  getAnalytics(
    @Query('days', new ParseIntPipe({ optional: true })) days?: number,
  ) {
    return this.adminService.getAnalytics(days ?? 14);
  }

  @Get('login-activity')
  listLoginActivity(@Query() query: LoginActivityQueryDto) {
    return this.adminService.listLoginActivity(query);
  }

  @Get('users')
  listUsers(@Query() query: AdminUsersQueryDto) {
    return this.adminService.listUsers(query);
  }

  @Get('users/:id')
  getUserDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserDetail(id);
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

  @Post('users/:id/send-password-reset')
  sendPasswordResetLink(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.sendPasswordResetLink(
      req.user,
      id,
      this.extractIp(req),
    );
  }

  @Post('users/:id/force-logout')
  forceLogoutUser(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.forceLogoutUser(
      req.user,
      id,
      this.extractIp(req),
    );
  }

  @Post('users/:id/resend-verification')
  resendVerification(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.resendVerification(
      req.user,
      id,
      this.extractIp(req),
    );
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

  @Patch('banks/:id/restore')
  restoreBank(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.restoreBank(req.user, id, this.extractIp(req));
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

  @Patch('fd-products/:id/restore')
  restoreFdProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.restoreFdProduct(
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

  @Patch('loan-products/:id/restore')
  restoreLoanProduct(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.restoreLoanProduct(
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

  @Patch('cards/:id/restore')
  restoreCard(
    @Req() req: AdminAuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.restoreCard(req.user, id, this.extractIp(req));
  }

  @Post('bulk/rates')
  bulkUpdateBankRates(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: BulkUpdateBankRatesDto,
  ) {
    return this.adminService.bulkUpdateBankRates(
      req.user,
      dto,
      this.extractIp(req),
    );
  }

  @Post('import/preview')
  previewRateCsvImport(@Body() dto: RateCsvImportDto) {
    return this.adminService.previewRateCsvImport(dto);
  }

  @Post('import/commit')
  commitRateCsvImport(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: RateCsvImportDto,
  ) {
    return this.adminService.commitRateCsvImport(
      req.user,
      dto,
      this.extractIp(req),
    );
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

  @Get('site-settings/home-verified')
  getHomeVerifiedSetting() {
    return this.adminService.getHomeVerifiedSetting();
  }

  @Patch('site-settings/home-verified')
  updateHomeVerifiedSetting(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: UpdateHomeVerifiedTextDto,
  ) {
    return this.adminService.updateHomeVerifiedSetting(
      req.user,
      dto,
      this.extractIp(req),
    );
  }

  @Get('audit-logs')
  listAuditLogs(
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.auditLogService.findRecent(limit ?? 500);
  }

  @Get('comparison-activity')
  listComparisonActivity(
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.adminService.listComparisonActivity(limit ?? 500);
  }

  @Get('otp-codes')
  listOtpCodes(
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.adminService.listOtpCodes(limit ?? 500);
  }

  @Get('login-attempts')
  listLoginAttempts(
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.adminService.listLoginAttempts(limit ?? 500);
  }

  @Get('site-settings')
  listSiteSettings() {
    return this.adminService.listSiteSettings();
  }

  @Get('site-config')
  getSiteConfig() {
    return this.adminService.getSiteConfig();
  }

  @Patch('site-config/content')
  updateSiteContent(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: UpdateSiteContentDto,
  ) {
    return this.adminService.updateSiteContent(
      req.user,
      dto,
      this.extractIp(req),
    );
  }

  @Patch('site-config/visibility')
  updateSiteVisibility(
    @Req() req: AdminAuthenticatedRequest,
    @Body() dto: UpdateSiteVisibilityDto,
  ) {
    return this.adminService.updateSiteVisibility(
      req.user,
      dto,
      this.extractIp(req),
    );
  }

  @Post('uploads/image')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_IMAGE_UPLOAD_BYTES },
    }),
  )
  uploadMediaImage(
    @Req() req: AdminAuthenticatedRequest,
    @UploadedFile() file: UploadedBinaryFile | undefined,
  ) {
    return this.adminService.uploadMediaImage(
      req.user,
      file,
      this.extractIp(req),
    );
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
