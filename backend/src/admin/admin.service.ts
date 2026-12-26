import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { Announcement } from '../announcements/announcement.entity';
import { AnnouncementsService } from '../announcements/announcements.service';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
} from '../announcements/dto/announcement.dto';
import { OtpCode } from '../auth/otp-code.entity';
import { Bank } from '../banks/bank.entity';
import { CreditCard } from '../cards/credit-card.entity';
import { FdProduct } from '../fd/fd-product.entity';
import { LoanProduct } from '../loans/loan-product.entity';
import { SafeUser, User, UserRole } from '../users/user.entity';
import { AuditLogService } from './audit-log.service';
import {
  AdminUsersQueryDto,
  SaveBankDto,
  SaveCreditCardDto,
  SaveFdProductDto,
  SaveLoanProductDto,
} from './dto/admin-data.dto';

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: UserRole;
  isBlocked: boolean;
  blockedAt: string | null;
  createdAt: string;
}

export interface PaginatedAdminUsers {
  items: AdminUserItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminOverviewStats {
  totalUsers: number;
  newSignupsThisWeek: number;
  totalBanks: number;
  activeBanks: number;
  totalFdRecords: number;
  activeFdRecords: number;
  totalLoanRecords: number;
  activeLoanRecords: number;
  totalCardRecords: number;
  activeCardRecords: number;
  lastDataUpdateDate: string | null;
}

export type ExportableTable =
  | 'users'
  | 'banks'
  | 'fd-products'
  | 'loan-products'
  | 'cards'
  | 'audit-logs';

function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}

function sanitizeOptionalText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const cleaned = sanitizeText(value);
  return cleaned.length > 0 ? cleaned : null;
}

function parseOptionalDateInput(value: string | null | undefined): Date | null {
  if (value === undefined || value === null || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Invalid date format.');
  }
  return parsed;
}

/**
 * Escapes RFC-4180 CSV cells and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  let str =
    raw instanceof Date ? raw.toISOString() : String(raw);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(
  headers: string[],
  rows: Array<Array<unknown>>,
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(OtpCode)
    private readonly otpRepo: Repository<OtpCode>,
    @InjectRepository(Bank)
    private readonly bankRepo: Repository<Bank>,
    @InjectRepository(FdProduct)
    private readonly fdRepo: Repository<FdProduct>,
    @InjectRepository(LoanProduct)
    private readonly loanRepo: Repository<LoanProduct>,
    @InjectRepository(CreditCard)
    private readonly cardRepo: Repository<CreditCard>,
    private readonly announcementsService: AnnouncementsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async getOverview(): Promise<AdminOverviewStats> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newSignupsThisWeek,
      totalBanks,
      activeBanks,
      totalFdRecords,
      activeFdRecords,
      totalLoanRecords,
      activeLoanRecords,
      totalCardRecords,
      activeCardRecords,
      latestBank,
      latestFd,
      latestLoan,
      latestCard,
    ] = await Promise.all([
      this.userRepo.count(),
      this.userRepo.count({ where: { createdAt: MoreThanOrEqual(sevenDaysAgo) } }),
      this.bankRepo.count(),
      this.bankRepo.count({ where: { isActive: true } }),
      this.fdRepo.count(),
      this.fdRepo.count({ where: { isActive: true } }),
      this.loanRepo.count(),
      this.loanRepo.count({ where: { isActive: true } }),
      this.cardRepo.count(),
      this.cardRepo.count({ where: { isActive: true } }),
      this.bankRepo.find({ order: { lastUpdated: 'DESC' }, take: 1 }),
      this.fdRepo.find({ order: { lastUpdated: 'DESC' }, take: 1 }),
      this.loanRepo.find({ order: { lastUpdated: 'DESC' }, take: 1 }),
      this.cardRepo.find({ order: { lastUpdated: 'DESC' }, take: 1 }),
    ]);

    const dates = [
      latestBank[0]?.lastUpdated,
      latestFd[0]?.lastUpdated,
      latestLoan[0]?.lastUpdated,
      latestCard[0]?.lastUpdated,
    ].filter((d): d is Date => d instanceof Date && !Number.isNaN(d.getTime()));

    const lastDataUpdateDate =
      dates.length > 0
        ? new Date(Math.max(...dates.map((d) => d.getTime()))).toISOString()
        : null;

    return {
      totalUsers,
      newSignupsThisWeek,
      totalBanks,
      activeBanks,
      totalFdRecords,
      activeFdRecords,
      totalLoanRecords,
      activeLoanRecords,
      totalCardRecords,
      activeCardRecords,
      lastDataUpdateDate,
    };
  }

  async listUsers(query: AdminUsersQueryDto): Promise<PaginatedAdminUsers> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const qb = this.userRepo
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.phoneNumber',
        'user.emailVerified',
        'user.phoneVerified',
        'user.role',
        'user.isBlocked',
        'user.blockedAt',
        'user.createdAt',
      ]);

    if (query.search) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(user.name ILIKE :term OR user.email ILIKE :term OR COALESCE(user.phoneNumber, \'\') ILIKE :term)',
        { term },
      );
    }

    if (query.role === UserRole.USER || query.role === UserRole.ADMIN) {
      qb.andWhere('user.role = :role', { role: query.role });
    }

    if (query.verified === 'VERIFIED') {
      qb.andWhere('(user.emailVerified = true OR user.phoneVerified = true)');
    } else if (query.verified === 'UNVERIFIED') {
      qb.andWhere('(user.emailVerified = false AND user.phoneVerified = false)');
    }

    if (query.status === 'BLOCKED') {
      qb.andWhere('user.isBlocked = true');
    } else if (query.status === 'ACTIVE') {
      qb.andWhere('user.isBlocked = false');
    }

    qb.orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();

    return {
      items: rows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phoneNumber: u.phoneNumber ?? null,
        emailVerified: Boolean(u.emailVerified),
        phoneVerified: Boolean(u.phoneVerified),
        role: u.role,
        isBlocked: Boolean(u.isBlocked),
        blockedAt: u.blockedAt ? u.blockedAt.toISOString() : null,
        createdAt: u.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async setUserBlocked(
    actor: SafeUser,
    targetUserId: string,
    blocked: boolean,
    ipAddress: string | null,
  ): Promise<AdminUserItem> {
    if (actor.id === targetUserId && blocked) {
      throw new ForbiddenException('You cannot block your own admin account.');
    }

    const user = await this.userRepo.findOne({ where: { id: targetUserId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const prevBlocked = Boolean(user.isBlocked);
    user.isBlocked = blocked;
    user.blockedAt = blocked ? new Date() : null;
    const saved = await this.userRepo.save(user);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: blocked ? 'BLOCK_USER' : 'UNBLOCK_USER',
      entityType: 'user',
      entityId: saved.id,
      summary: `${blocked ? 'Blocked' : 'Unblocked'} user ${saved.email}.`,
      changes: { before: { isBlocked: prevBlocked }, after: { isBlocked: blocked } },
      ipAddress,
    });

    return this.toAdminUserItem(saved);
  }

  async setUserRole(
    actor: SafeUser,
    targetUserId: string,
    nextRole: UserRole,
    ipAddress: string | null,
  ): Promise<AdminUserItem> {
    if (actor.id === targetUserId && nextRole !== UserRole.ADMIN) {
      throw new ForbiddenException('You cannot demote your own admin account.');
    }

    const user = await this.userRepo.findOne({ where: { id: targetUserId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const prevRole = user.role;
    user.role = nextRole;
    const saved = await this.userRepo.save(user);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'CHANGE_USER_ROLE',
      entityType: 'user',
      entityId: saved.id,
      summary: `Changed role for ${saved.email} from ${prevRole} to ${nextRole}.`,
      changes: { before: { role: prevRole }, after: { role: nextRole } },
      ipAddress,
    });

    return this.toAdminUserItem(saved);
  }

  async deleteUser(
    actor: SafeUser,
    targetUserId: string,
    ipAddress: string | null,
  ): Promise<{ message: string }> {
    if (actor.id === targetUserId) {
      throw new ForbiddenException('You cannot delete your own admin account.');
    }

    const user = await this.userRepo.findOne({ where: { id: targetUserId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const targetEmail = user.email;
    await this.otpRepo.delete({ userId: targetUserId });
    await this.userRepo.remove(user);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'DELETE_USER',
      entityType: 'user',
      entityId: targetUserId,
      summary: `Deleted user account ${targetEmail}.`,
      ipAddress,
    });

    return { message: `Deleted user ${targetEmail}.` };
  }

  async listBanks(): Promise<Bank[]> {
    return this.bankRepo.find({ order: { name: 'ASC' } });
  }

  async createBank(
    actor: SafeUser,
    dto: SaveBankDto,
    ipAddress: string | null,
  ): Promise<Bank> {
    const name = sanitizeText(dto.name);
    const existing = await this.bankRepo.findOne({ where: { name } });
    if (existing) {
      throw new BadRequestException(`Bank "${name}" already exists.`);
    }

    const bank = this.bankRepo.create({
      name,
      shortName: sanitizeOptionalText(dto.shortName) ?? name,
      institutionType: dto.institutionType,
      ratingLabel: sanitizeOptionalText(dto.ratingLabel),
      logoPath: sanitizeOptionalText(dto.logoPath),
      officialUrl: sanitizeOptionalText(dto.officialUrl),
      sourceUrl: sanitizeOptionalText(dto.sourceUrl),
      isActive: dto.isActive ?? true,
      lastVerified: parseOptionalDateInput(dto.lastVerified),
    });

    const saved = await this.bankRepo.save(bank);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'CREATE_BANK',
      entityType: 'bank',
      entityId: saved.id,
      summary: `Added bank ${saved.name} (${saved.institutionType}).`,
      ipAddress,
    });
    return saved;
  }

  async updateBank(
    actor: SafeUser,
    id: string,
    dto: SaveBankDto,
    ipAddress: string | null,
  ): Promise<Bank> {
    const bank = await this.bankRepo.findOne({ where: { id } });
    if (!bank) {
      throw new NotFoundException('Bank not found.');
    }

    const nextName = sanitizeText(dto.name);
    const duplicate = await this.bankRepo.findOne({ where: { name: nextName } });
    if (duplicate && duplicate.id !== id) {
      throw new BadRequestException(`Bank "${nextName}" already exists.`);
    }

    const prevRateInfo = {
      name: bank.name,
      institutionType: bank.institutionType,
      isActive: bank.isActive,
    };

    bank.name = nextName;
    bank.shortName = sanitizeOptionalText(dto.shortName) ?? nextName;
    bank.institutionType = dto.institutionType;
    bank.ratingLabel = sanitizeOptionalText(dto.ratingLabel);
    bank.logoPath = sanitizeOptionalText(dto.logoPath);
    bank.officialUrl = sanitizeOptionalText(dto.officialUrl);
    bank.sourceUrl = sanitizeOptionalText(dto.sourceUrl);
    bank.isActive = dto.isActive ?? bank.isActive;
    bank.lastVerified =
      dto.lastVerified !== undefined
        ? parseOptionalDateInput(dto.lastVerified)
        : bank.lastVerified;
    bank.lastUpdated = new Date();

    const saved = await this.bankRepo.save(bank);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_BANK',
      entityType: 'bank',
      entityId: saved.id,
      summary: `Updated bank ${saved.name}.`,
      changes: {
        before: prevRateInfo,
        after: {
          name: saved.name,
          institutionType: saved.institutionType,
          isActive: saved.isActive,
        },
      },
      ipAddress,
    });
    return saved;
  }

  async deactivateBank(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<Bank> {
    const bank = await this.bankRepo.findOne({ where: { id } });
    if (!bank) {
      throw new NotFoundException('Bank not found.');
    }

    bank.isActive = false;
    bank.lastUpdated = new Date();
    const saved = await this.bankRepo.save(bank);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'DEACTIVATE_BANK',
      entityType: 'bank',
      entityId: saved.id,
      summary: `Deactivated bank ${saved.name}.`,
      ipAddress,
    });

    return saved;
  }

  async listFdProducts(): Promise<FdProduct[]> {
    return this.fdRepo
      .createQueryBuilder('fd')
      .innerJoinAndSelect('fd.bank', 'bank')
      .orderBy('bank.name', 'ASC')
      .addOrderBy('fd.minTenureMonths', 'ASC')
      .addOrderBy('fd.category', 'ASC')
      .getMany();
  }

  async createFdProduct(
    actor: SafeUser,
    dto: SaveFdProductDto,
    ipAddress: string | null,
  ): Promise<FdProduct> {
    this.assertValidRange(dto.minTenureMonths, dto.maxTenureMonths, 'tenure months');
    const bank = await this.requireBank(dto.bankId);

    const fd = this.fdRepo.create({
      bank,
      category: dto.category,
      minTenureMonths: dto.minTenureMonths,
      maxTenureMonths: dto.maxTenureMonths,
      slabLabel: sanitizeOptionalText(dto.slabLabel),
      interestRate: dto.interestRate,
      compoundingPerYear: dto.compoundingPerYear ?? 4,
      isActive: dto.isActive ?? true,
      lastVerified: parseOptionalDateInput(dto.lastVerified),
      sourceUrl: sanitizeOptionalText(dto.sourceUrl),
      expiresAt: parseOptionalDateInput(dto.expiresAt),
    });

    const saved = await this.fdRepo.save(fd);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'CREATE_FD_PRODUCT',
      entityType: 'fd_product',
      entityId: saved.id,
      summary: `Created FD rate ${saved.interestRate}% for ${bank.name} (${saved.category}, ${saved.minTenureMonths}-${saved.maxTenureMonths}m).`,
      ipAddress,
    });
    return saved;
  }

  async updateFdProduct(
    actor: SafeUser,
    id: string,
    dto: SaveFdProductDto,
    ipAddress: string | null,
  ): Promise<FdProduct> {
    this.assertValidRange(dto.minTenureMonths, dto.maxTenureMonths, 'tenure months');
    const fd = await this.fdRepo.findOne({ where: { id } });
    if (!fd) {
      throw new NotFoundException('FD record not found.');
    }

    const bank = await this.requireBank(dto.bankId);
    const beforeRate = fd.interestRate;

    fd.bank = bank;
    fd.category = dto.category;
    fd.minTenureMonths = dto.minTenureMonths;
    fd.maxTenureMonths = dto.maxTenureMonths;
    fd.slabLabel = sanitizeOptionalText(dto.slabLabel);
    fd.interestRate = dto.interestRate;
    fd.compoundingPerYear = dto.compoundingPerYear ?? fd.compoundingPerYear;
    fd.isActive = dto.isActive ?? fd.isActive;
    fd.lastVerified =
      dto.lastVerified !== undefined
        ? parseOptionalDateInput(dto.lastVerified)
        : fd.lastVerified;
    fd.sourceUrl =
      dto.sourceUrl !== undefined
        ? sanitizeOptionalText(dto.sourceUrl)
        : fd.sourceUrl;
    fd.expiresAt =
      dto.expiresAt !== undefined
        ? parseOptionalDateInput(dto.expiresAt)
        : fd.expiresAt;
    fd.lastUpdated = new Date();

    const saved = await this.fdRepo.save(fd);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_FD_PRODUCT',
      entityType: 'fd_product',
      entityId: saved.id,
      summary: `Updated FD rate for ${bank.name} (${saved.category}, ${saved.minTenureMonths}-${saved.maxTenureMonths}m): ${beforeRate}% -> ${saved.interestRate}%.`,
      changes: {
        before: { interestRate: beforeRate },
        after: { interestRate: saved.interestRate, isActive: saved.isActive },
      },
      ipAddress,
    });
    return saved;
  }

  async deactivateFdProduct(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<FdProduct> {
    const fd = await this.fdRepo.findOne({ where: { id } });
    if (!fd) {
      throw new NotFoundException('FD record not found.');
    }

    fd.isActive = false;
    fd.lastUpdated = new Date();
    const saved = await this.fdRepo.save(fd);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'DEACTIVATE_FD_PRODUCT',
      entityType: 'fd_product',
      entityId: saved.id,
      summary: `Deactivated FD product (${fd.bank.name}, ${fd.category}).`,
      ipAddress,
    });
    return saved;
  }

  async listLoanProducts(): Promise<LoanProduct[]> {
    return this.loanRepo
      .createQueryBuilder('loan')
      .innerJoinAndSelect('loan.bank', 'bank')
      .orderBy('loan.loanType', 'ASC')
      .addOrderBy('loan.interestRate', 'ASC')
      .getMany();
  }

  async createLoanProduct(
    actor: SafeUser,
    dto: SaveLoanProductDto,
    ipAddress: string | null,
  ): Promise<LoanProduct> {
    this.assertValidRange(dto.minAmount, dto.maxAmount, 'loan amount');
    this.assertValidRange(dto.minTenureMonths, dto.maxTenureMonths, 'tenure months');
    const bank = await this.requireBank(dto.bankId);

    const loan = this.loanRepo.create({
      bank,
      loanType: dto.loanType,
      minAmount: dto.minAmount,
      maxAmount: dto.maxAmount,
      minTenureMonths: dto.minTenureMonths,
      maxTenureMonths: dto.maxTenureMonths,
      interestRate: dto.interestRate,
      processingFeePercent: dto.processingFeePercent,
      processingFeeFixed: dto.processingFeeFixed,
      minCibilScore: dto.minCibilScore,
      isActive: dto.isActive ?? true,
      lastVerified: parseOptionalDateInput(dto.lastVerified),
      sourceUrl: sanitizeOptionalText(dto.sourceUrl),
      expiresAt: parseOptionalDateInput(dto.expiresAt),
    });

    const saved = await this.loanRepo.save(loan);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'CREATE_LOAN_PRODUCT',
      entityType: 'loan_product',
      entityId: saved.id,
      summary: `Created ${saved.loanType} loan rate ${saved.interestRate}% for ${bank.name}.`,
      ipAddress,
    });
    return saved;
  }

  async updateLoanProduct(
    actor: SafeUser,
    id: string,
    dto: SaveLoanProductDto,
    ipAddress: string | null,
  ): Promise<LoanProduct> {
    this.assertValidRange(dto.minAmount, dto.maxAmount, 'loan amount');
    this.assertValidRange(dto.minTenureMonths, dto.maxTenureMonths, 'tenure months');
    const loan = await this.loanRepo.findOne({ where: { id } });
    if (!loan) {
      throw new NotFoundException('Loan product not found.');
    }

    const bank = await this.requireBank(dto.bankId);
    const beforeRate = loan.interestRate;

    loan.bank = bank;
    loan.loanType = dto.loanType;
    loan.minAmount = dto.minAmount;
    loan.maxAmount = dto.maxAmount;
    loan.minTenureMonths = dto.minTenureMonths;
    loan.maxTenureMonths = dto.maxTenureMonths;
    loan.interestRate = dto.interestRate;
    loan.processingFeePercent = dto.processingFeePercent;
    loan.processingFeeFixed = dto.processingFeeFixed;
    loan.minCibilScore = dto.minCibilScore;
    loan.isActive = dto.isActive ?? loan.isActive;
    loan.lastVerified =
      dto.lastVerified !== undefined
        ? parseOptionalDateInput(dto.lastVerified)
        : loan.lastVerified;
    loan.sourceUrl =
      dto.sourceUrl !== undefined
        ? sanitizeOptionalText(dto.sourceUrl)
        : loan.sourceUrl;
    loan.expiresAt =
      dto.expiresAt !== undefined
        ? parseOptionalDateInput(dto.expiresAt)
        : loan.expiresAt;
    loan.lastUpdated = new Date();

    const saved = await this.loanRepo.save(loan);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_LOAN_PRODUCT',
      entityType: 'loan_product',
      entityId: saved.id,
      summary: `Updated ${saved.loanType} loan rate for ${bank.name}: ${beforeRate}% -> ${saved.interestRate}%.`,
      changes: {
        before: { interestRate: beforeRate },
        after: { interestRate: saved.interestRate, isActive: saved.isActive },
      },
      ipAddress,
    });
    return saved;
  }

  async deactivateLoanProduct(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<LoanProduct> {
    const loan = await this.loanRepo.findOne({ where: { id } });
    if (!loan) {
      throw new NotFoundException('Loan product not found.');
    }

    loan.isActive = false;
    loan.lastUpdated = new Date();
    const saved = await this.loanRepo.save(loan);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'DEACTIVATE_LOAN_PRODUCT',
      entityType: 'loan_product',
      entityId: saved.id,
      summary: `Deactivated ${loan.loanType} loan product (${loan.bank.name}).`,
      ipAddress,
    });
    return saved;
  }

  async listCards(): Promise<CreditCard[]> {
    return this.cardRepo
      .createQueryBuilder('card')
      .innerJoinAndSelect('card.bank', 'bank')
      .orderBy('bank.name', 'ASC')
      .addOrderBy('card.cardName', 'ASC')
      .getMany();
  }

  async createCard(
    actor: SafeUser,
    dto: SaveCreditCardDto,
    ipAddress: string | null,
  ): Promise<CreditCard> {
    const bank = await this.requireBank(dto.bankId);
    const card = this.cardRepo.create({
      bank,
      cardName: sanitizeText(dto.cardName),
      tierLabel: sanitizeOptionalText(dto.tierLabel) ?? 'SIGNATURE',
      cardTheme: sanitizeOptionalText(dto.cardTheme) ?? 'navy',
      bestRewardLabel: sanitizeText(dto.bestRewardLabel),
      rewardRateDisplay: sanitizeText(dto.rewardRateDisplay),
      maxCashbackRate: dto.maxCashbackRate,
      annualFee: dto.annualFee,
      foodRate: dto.foodRate,
      fuelRate: dto.fuelRate,
      shoppingRate: dto.shoppingRate,
      travelRate: dto.travelRate,
      otherRate: dto.otherRate,
      monthlyRewardCap: dto.monthlyRewardCap ?? null,
      foodRewardCap: dto.foodRewardCap ?? null,
      fuelRewardCap: dto.fuelRewardCap ?? null,
      shoppingRewardCap: dto.shoppingRewardCap ?? null,
      travelRewardCap: dto.travelRewardCap ?? null,
      otherRewardCap: dto.otherRewardCap ?? null,
      minCibilScore: dto.minCibilScore,
      officialUrl: sanitizeOptionalText(dto.officialUrl),
      conditions: sanitizeOptionalText(dto.conditions),
      sourceUrl: sanitizeOptionalText(dto.sourceUrl),
      isActive: dto.isActive ?? true,
      lastVerified: parseOptionalDateInput(dto.lastVerified),
      expiresAt: parseOptionalDateInput(dto.expiresAt),
    });

    const saved = await this.cardRepo.save(card);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'CREATE_CARD',
      entityType: 'credit_card',
      entityId: saved.id,
      summary: `Created credit card ${saved.cardName} (${bank.name}).`,
      ipAddress,
    });
    return saved;
  }

  async updateCard(
    actor: SafeUser,
    id: string,
    dto: SaveCreditCardDto,
    ipAddress: string | null,
  ): Promise<CreditCard> {
    const card = await this.cardRepo.findOne({ where: { id } });
    if (!card) {
      throw new NotFoundException('Credit card not found.');
    }

    const bank = await this.requireBank(dto.bankId);
    const prevFee = card.annualFee;

    card.bank = bank;
    card.cardName = sanitizeText(dto.cardName);
    card.tierLabel = sanitizeOptionalText(dto.tierLabel) ?? card.tierLabel;
    card.cardTheme = sanitizeOptionalText(dto.cardTheme) ?? card.cardTheme;
    card.bestRewardLabel = sanitizeText(dto.bestRewardLabel);
    card.rewardRateDisplay = sanitizeText(dto.rewardRateDisplay);
    card.maxCashbackRate = dto.maxCashbackRate;
    card.annualFee = dto.annualFee;
    card.foodRate = dto.foodRate;
    card.fuelRate = dto.fuelRate;
    card.shoppingRate = dto.shoppingRate;
    card.travelRate = dto.travelRate;
    card.otherRate = dto.otherRate;
    card.monthlyRewardCap =
      dto.monthlyRewardCap !== undefined ? dto.monthlyRewardCap : card.monthlyRewardCap;
    card.foodRewardCap =
      dto.foodRewardCap !== undefined ? dto.foodRewardCap : card.foodRewardCap;
    card.fuelRewardCap =
      dto.fuelRewardCap !== undefined ? dto.fuelRewardCap : card.fuelRewardCap;
    card.shoppingRewardCap =
      dto.shoppingRewardCap !== undefined ? dto.shoppingRewardCap : card.shoppingRewardCap;
    card.travelRewardCap =
      dto.travelRewardCap !== undefined ? dto.travelRewardCap : card.travelRewardCap;
    card.otherRewardCap =
      dto.otherRewardCap !== undefined ? dto.otherRewardCap : card.otherRewardCap;
    card.minCibilScore = dto.minCibilScore;
    card.officialUrl =
      dto.officialUrl !== undefined ? sanitizeOptionalText(dto.officialUrl) : card.officialUrl;
    card.conditions =
      dto.conditions !== undefined ? sanitizeOptionalText(dto.conditions) : card.conditions;
    card.sourceUrl =
      dto.sourceUrl !== undefined ? sanitizeOptionalText(dto.sourceUrl) : card.sourceUrl;
    card.isActive = dto.isActive ?? card.isActive;
    card.lastVerified =
      dto.lastVerified !== undefined
        ? parseOptionalDateInput(dto.lastVerified)
        : card.lastVerified;
    card.expiresAt =
      dto.expiresAt !== undefined ? parseOptionalDateInput(dto.expiresAt) : card.expiresAt;
    card.lastUpdated = new Date();

    const saved = await this.cardRepo.save(card);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_CARD',
      entityType: 'credit_card',
      entityId: saved.id,
      summary: `Updated card ${saved.cardName} (${bank.name}).`,
      changes: {
        before: { annualFee: prevFee },
        after: { annualFee: saved.annualFee, isActive: saved.isActive },
      },
      ipAddress,
    });
    return saved;
  }

  async deactivateCard(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<CreditCard> {
    const card = await this.cardRepo.findOne({ where: { id } });
    if (!card) {
      throw new NotFoundException('Credit card not found.');
    }

    card.isActive = false;
    card.lastUpdated = new Date();
    const saved = await this.cardRepo.save(card);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'DEACTIVATE_CARD',
      entityType: 'credit_card',
      entityId: saved.id,
      summary: `Deactivated card ${saved.cardName}.`,
      ipAddress,
    });
    return saved;
  }

  async listAnnouncements(): Promise<Announcement[]> {
    return this.announcementsService.findAll();
  }

  async createAnnouncement(
    actor: SafeUser,
    dto: CreateAnnouncementDto,
    ipAddress: string | null,
  ): Promise<Announcement> {
    const created = await this.announcementsService.create(dto);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'CREATE_ANNOUNCEMENT',
      entityType: 'announcement',
      entityId: created.id,
      summary: `Created announcement "${created.title}".`,
      ipAddress,
    });
    return created;
  }

  async updateAnnouncement(
    actor: SafeUser,
    id: string,
    dto: UpdateAnnouncementDto,
    ipAddress: string | null,
  ): Promise<Announcement> {
    const updated = await this.announcementsService.update(id, dto);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_ANNOUNCEMENT',
      entityType: 'announcement',
      entityId: updated.id,
      summary: `Updated announcement "${updated.title}".`,
      ipAddress,
    });
    return updated;
  }

  async deleteAnnouncement(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<{ message: string }> {
    const result = await this.announcementsService.remove(id);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'DELETE_ANNOUNCEMENT',
      entityType: 'announcement',
      entityId: id,
      summary: `Deleted announcement ${id}.`,
      ipAddress,
    });
    return result;
  }

  async exportTableCsv(table: ExportableTable): Promise<{
    filename: string;
    csv: string;
  }> {
    if (table === 'users') {
      const users = await this.userRepo
        .createQueryBuilder('u')
        .select([
          'u.id',
          'u.name',
          'u.email',
          'u.phoneNumber',
          'u.role',
          'u.emailVerified',
          'u.phoneVerified',
          'u.isBlocked',
          'u.createdAt',
        ])
        .orderBy('u.createdAt', 'DESC')
        .getMany();

      return {
        filename: 'comparex-users.csv',
        csv: buildCsvDocument(
          [
            'ID',
            'Name',
            'Email',
            'Phone',
            'Role',
            'Email Verified',
            'Phone Verified',
            'Blocked',
            'Created At',
          ],
          users.map((u) => [
            u.id,
            u.name,
            u.email,
            u.phoneNumber ?? '',
            u.role,
            u.emailVerified,
            u.phoneVerified,
            Boolean(u.isBlocked),
            u.createdAt,
          ]),
        ),
      };
    }

    if (table === 'banks') {
      const banks = await this.listBanks();
      return {
        filename: 'comparex-banks.csv',
        csv: buildCsvDocument(
          [
            'ID',
            'Name',
            'Short Name',
            'Type',
            'Rating Label',
            'Active',
            'Official URL',
            'Source URL',
            'Last Updated',
            'Last Verified',
          ],
          banks.map((b) => [
            b.id,
            b.name,
            b.shortName ?? '',
            b.institutionType,
            b.ratingLabel ?? '',
            b.isActive,
            b.officialUrl ?? '',
            b.sourceUrl ?? '',
            b.lastUpdated,
            b.lastVerified,
          ]),
        ),
      };
    }

    if (table === 'fd-products') {
      const fds = await this.listFdProducts();
      return {
        filename: 'comparex-fd-products.csv',
        csv: buildCsvDocument(
          [
            'ID',
            'Bank',
            'Category',
            'Min Months',
            'Max Months',
            'Slab Label',
            'Interest Rate (%)',
            'Compounding/Yr',
            'Active',
            'Last Updated',
            'Last Verified',
            'Source URL',
            'Expires At',
          ],
          fds.map((f) => [
            f.id,
            f.bank?.name ?? '',
            f.category,
            f.minTenureMonths,
            f.maxTenureMonths,
            f.slabLabel ?? '',
            f.interestRate,
            f.compoundingPerYear,
            f.isActive,
            f.lastUpdated,
            f.lastVerified,
            f.sourceUrl ?? '',
            f.expiresAt,
          ]),
        ),
      };
    }

    if (table === 'loan-products') {
      const loans = await this.listLoanProducts();
      return {
        filename: 'comparex-loan-products.csv',
        csv: buildCsvDocument(
          [
            'ID',
            'Bank',
            'Loan Type',
            'Min Amount',
            'Max Amount',
            'Min Months',
            'Max Months',
            'Interest Rate (%)',
            'Processing Fee (%)',
            'Processing Fee (Fixed)',
            'Min CIBIL',
            'Active',
            'Last Updated',
            'Last Verified',
            'Source URL',
            'Expires At',
          ],
          loans.map((l) => [
            l.id,
            l.bank?.name ?? '',
            l.loanType,
            l.minAmount,
            l.maxAmount,
            l.minTenureMonths,
            l.maxTenureMonths,
            l.interestRate,
            l.processingFeePercent,
            l.processingFeeFixed,
            l.minCibilScore,
            l.isActive,
            l.lastUpdated,
            l.lastVerified,
            l.sourceUrl ?? '',
            l.expiresAt,
          ]),
        ),
      };
    }

    if (table === 'cards') {
      const cards = await this.listCards();
      return {
        filename: 'comparex-cards.csv',
        csv: buildCsvDocument(
          [
            'ID',
            'Bank',
            'Card Name',
            'Tier',
            'Best Reward',
            'Max Cashback (%)',
            'Annual Fee',
            'Food (%)',
            'Fuel (%)',
            'Shopping (%)',
            'Travel (%)',
            'Other (%)',
            'Monthly Cap',
            'Min CIBIL',
            'Conditions',
            'Active',
            'Last Updated',
            'Last Verified',
            'Source URL',
            'Expires At',
          ],
          cards.map((c) => [
            c.id,
            c.bank?.name ?? '',
            c.cardName,
            c.tierLabel,
            c.bestRewardLabel,
            c.maxCashbackRate,
            c.annualFee,
            c.foodRate,
            c.fuelRate,
            c.shoppingRate,
            c.travelRate,
            c.otherRate,
            c.monthlyRewardCap ?? '',
            c.minCibilScore,
            c.conditions ?? '',
            c.isActive,
            c.lastUpdated,
            c.lastVerified,
            c.sourceUrl ?? '',
            c.expiresAt,
          ]),
        ),
      };
    }

    if (table === 'audit-logs') {
      const logs = await this.auditLogService.findRecent(500);
      return {
        filename: 'comparex-audit-logs.csv',
        csv: buildCsvDocument(
          ['ID', 'Actor Email', 'Action', 'Entity Type', 'Entity ID', 'Summary', 'IP', 'Created At'],
          logs.map((a) => [
            a.id,
            a.actorEmail,
            a.action,
            a.entityType,
            a.entityId ?? '',
            a.summary,
            a.ipAddress ?? '',
            a.createdAt,
          ]),
        ),
      };
    }

    throw new BadRequestException('Unsupported export table.');
  }

  private async requireBank(bankId: string): Promise<Bank> {
    const bank = await this.bankRepo.findOne({ where: { id: bankId } });
    if (!bank) {
      throw new NotFoundException('Referenced bank not found.');
    }
    return bank;
  }

  private assertValidRange(min: number, max: number, label: string): void {
    if (min > max) {
      throw new BadRequestException(`Minimum ${label} cannot exceed maximum ${label}.`);
    }
  }

  private toAdminUserItem(u: User): AdminUserItem {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phoneNumber: u.phoneNumber ?? null,
      emailVerified: Boolean(u.emailVerified),
      phoneVerified: Boolean(u.phoneVerified),
      role: u.role,
      isBlocked: Boolean(u.isBlocked),
      blockedAt: u.blockedAt ? u.blockedAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
    };
  }
}
