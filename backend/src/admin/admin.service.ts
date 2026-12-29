import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { ComparisonActivity } from '../activity/comparison-activity.entity';
import { LoginActivity } from '../activity/login-activity.entity';
import { Announcement } from '../announcements/announcement.entity';
import { AnnouncementsService } from '../announcements/announcements.service';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
} from '../announcements/dto/announcement.dto';
import { OtpChannel, OtpCode, OtpPurpose } from '../auth/otp-code.entity';
import { OtpService } from '../auth/otp.service';
import { Bank } from '../banks/bank.entity';
import { CreditCard } from '../cards/credit-card.entity';
import { FdProduct } from '../fd/fd-product.entity';
import { HomeService } from '../home/home.service';
import {
  DEFAULT_SITE_CONFIG,
  HOME_VERIFIED_TEXT_SETTING_KEY,
  PublicSiteConfig,
  SITE_CONTENT_SETTING_KEY,
  SITE_VISIBILITY_SETTING_KEY,
} from '../home/site-config.types';
import { SiteSetting } from '../home/site-setting.entity';
import { LoanProduct } from '../loans/loan-product.entity';
import { SafeUser, User, UserRole } from '../users/user.entity';
import { AdminLoginAttempt } from './admin-login-attempt.entity';
import {
  buildRateCsvPreview,
  CsvImportPreviewResult,
} from './admin-rate-import.util';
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
} from './dto/admin-data.dto';
import {
  saveValidatedUploadImage,
  UploadedBinaryFile,
} from './image-upload.util';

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
  lastLogin: string | null;
  lastSeen: string | null;
  isOnline: boolean;
  totalLogins: number;
  passwordSet: boolean;
  passwordChangedAt: string | null;
  createdAt: string;
}

export interface AdminComparisonItem {
  id: string;
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  toolType: string;
  summary: string;
  createdAt: string;
}

export interface AdminOtpMetaItem {
  id: string;
  userId: string | null;
  purpose: string;
  channel: string;
  maskedTarget: string;
  attempts: number;
  expiresAt: string;
  used: boolean;
  usedAt: string | null;
  requestIp: string | null;
  createdAt: string;
}

export interface AdminLoginAttemptItem {
  id: string;
  email: string;
  ipAddress: string | null;
  failedAttempts: number;
  lockedUntil: string | null;
  lastAttemptAt: string | null;
  updatedAt: string;
}

export interface AdminSiteSettingItem {
  key: string;
  value: string | null;
  updatedBy: string | null;
  updatedAt: string;
}

export interface PaginatedAdminUsers {
  items: AdminUserItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LoginActivityItem {
  id: string;
  userId: string | null;
  email: string;
  eventType: string;
  loginTime: string;
  logoutTime: string | null;
  ipAddress: string | null;
  browserDevice: string | null;
  success: boolean;
  failureReason: string | null;
}

export interface PaginatedLoginActivity {
  items: LoginActivityItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminUserDetailResponse {
  user: AdminUserItem;
  loginHistory: LoginActivityItem[];
  comparisons: Array<{
    id: string;
    toolType: string;
    summary: string;
    createdAt: string;
  }>;
}

export interface AdminOverviewStats {
  totalUsers: number;
  newSignupsThisWeek: number;
  activeUsersToday: number;
  failedLoginsToday: number;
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

export interface AdminAnalyticsResponse {
  days: number;
  signupsPerDay: Array<{ date: string; label: string; count: number }>;
  loginsPerDay: Array<{
    date: string;
    label: string;
    successCount: number;
    failedCount: number;
  }>;
  toolUsage: Array<{ tool: 'FD' | 'LOAN' | 'CARD'; count: number }>;
}

export type ExportableTable =
  | 'users'
  | 'banks'
  | 'fd-products'
  | 'loan-products'
  | 'cards'
  | 'rewards'
  | 'audit-logs'
  | 'login-activity'
  | 'announcements'
  | 'comparison-activity'
  | 'otp-codes'
  | 'login-attempts'
  | 'site-settings';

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

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(dayKey: string): string {
  const parsed = new Date(`${dayKey}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime())
    ? dayKey
    : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/**
 * Escapes RFC-4180 CSV cells and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  let str = raw instanceof Date ? raw.toISOString() : String(raw);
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

const ONLINE_WINDOW_MS = 5 * 60 * 1000;

const USER_SORT_COLUMNS: Record<string, string> = {
  createdAt: 'user.createdAt',
  lastLogin: 'user.lastLogin',
  lastSeen: 'user.lastSeen',
  totalLogins: 'user.totalLogins',
  name: 'user.name',
  email: 'user.email',
  role: 'user.role',
  isBlocked: 'user.isBlocked',
};

const LOGIN_ACTIVITY_SORT_COLUMNS: Record<string, string> = {
  loginTime: 'la.loginTime',
  email: 'la.email',
  eventType: 'la.eventType',
  success: 'la.success',
};

function maskTargetForTable(channel: string, target: string): string {
  const cleaned = target.trim();
  if (!cleaned) return '—';
  if (channel === 'EMAIL' || cleaned.includes('@')) {
    const [local, domain] = cleaned.split('@');
    if (!domain) return '***';
    const prefix = local.slice(0, Math.min(2, local.length));
    return `${prefix}***@${domain}`;
  }
  const visible = cleaned.slice(-4);
  return `${'*'.repeat(Math.max(4, cleaned.length - 4))}${visible}`;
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
    @InjectRepository(LoginActivity)
    private readonly loginActivityRepo: Repository<LoginActivity>,
    @InjectRepository(ComparisonActivity)
    private readonly comparisonRepo: Repository<ComparisonActivity>,
    private readonly announcementsService: AnnouncementsService,
    private readonly auditLogService: AuditLogService,
    @Optional() private readonly otpService?: OtpService,
    @Optional() private readonly configService?: ConfigService,
    @Optional()
    @InjectRepository(SiteSetting)
    private readonly siteSettingRepo?: Repository<SiteSetting>,
    @Optional()
    @InjectRepository(AdminLoginAttempt)
    private readonly attemptRepo?: Repository<AdminLoginAttempt>,
    @Optional()
    private readonly homeService?: HomeService,
    @Optional()
    private readonly activityService?: ActivityService,
  ) {}

  async getOverview(): Promise<AdminOverviewStats> {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newSignupsThisWeek,
      activeUsersRows,
      failedLoginsToday,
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
      this.loginActivityRepo
        .createQueryBuilder('la')
        .select('DISTINCT la.userId', 'userId')
        .where('la.loginTime >= :startOfToday', { startOfToday })
        .andWhere('la.success = true')
        .andWhere('la.userId IS NOT NULL')
        .getRawMany<{ userId: string }>(),
      this.loginActivityRepo.count({
        where: {
          loginTime: MoreThanOrEqual(startOfToday),
          success: false,
        },
      }),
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
      activeUsersToday: activeUsersRows.length,
      failedLoginsToday,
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

  async getAnalytics(days = 14): Promise<AdminAnalyticsResponse> {
    const safeDays = Math.min(Math.max(days, 7), 30);
    const now = new Date();
    const startDate = new Date(now.getTime() - (safeDays - 1) * 86400000);
    startDate.setUTCHours(0, 0, 0, 0);

    const [users, activities, comparisons] = await Promise.all([
      this.userRepo
        .createQueryBuilder('u')
        .select(['u.id', 'u.createdAt'])
        .where('u.createdAt >= :startDate', { startDate })
        .getMany(),
      this.loginActivityRepo
        .createQueryBuilder('la')
        .select(['la.id', 'la.eventType', 'la.loginTime', 'la.success'])
        .where('la.loginTime >= :startDate', { startDate })
        .getMany(),
      this.comparisonRepo
        .createQueryBuilder('ca')
        .select(['ca.toolType AS tool', 'COUNT(*)::int AS count'])
        .groupBy('ca.toolType')
        .getRawMany<{ tool: 'FD' | 'LOAN' | 'CARD'; count: number }>(),
    ]);

    const dayKeys: string[] = [];
    for (let i = 0; i < safeDays; i += 1) {
      const d = new Date(startDate.getTime() + i * 86400000);
      dayKeys.push(toDayKey(d));
    }

    const signupCounts = new Map<string, number>();
    for (const u of users) {
      const key = toDayKey(u.createdAt);
      signupCounts.set(key, (signupCounts.get(key) ?? 0) + 1);
    }

    const loginSuccessCounts = new Map<string, number>();
    const loginFailCounts = new Map<string, number>();
    for (const act of activities) {
      if (act.eventType !== 'LOGIN' && act.eventType !== 'ADMIN_LOGIN') {
        continue;
      }
      const key = toDayKey(act.loginTime);
      if (act.success) {
        loginSuccessCounts.set(key, (loginSuccessCounts.get(key) ?? 0) + 1);
      } else {
        loginFailCounts.set(key, (loginFailCounts.get(key) ?? 0) + 1);
      }
    }

    const toolCountMap = new Map<'FD' | 'LOAN' | 'CARD', number>([
      ['FD', 0],
      ['LOAN', 0],
      ['CARD', 0],
    ]);
    for (const row of comparisons) {
      if (toolCountMap.has(row.tool)) {
        toolCountMap.set(row.tool, Number(row.count) || 0);
      }
    }

    return {
      days: safeDays,
      signupsPerDay: dayKeys.map((date) => ({
        date,
        label: formatDayLabel(date),
        count: signupCounts.get(date) ?? 0,
      })),
      loginsPerDay: dayKeys.map((date) => ({
        date,
        label: formatDayLabel(date),
        successCount: loginSuccessCounts.get(date) ?? 0,
        failedCount: loginFailCounts.get(date) ?? 0,
      })),
      toolUsage: (['FD', 'LOAN', 'CARD'] as const)
        .map((tool) => ({
          tool,
          count: toolCountMap.get(tool) ?? 0,
        }))
        .sort((a, b) => b.count - a.count),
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
        'user.lastLogin',
        'user.lastSeen',
        'user.totalLogins',
        'user.passwordChangedAt',
        'user.createdAt',
      ])
      .addSelect('user.passwordHash');

    if (query.search) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        "(user.name ILIKE :term OR user.email ILIKE :term OR COALESCE(user.phoneNumber, '') ILIKE :term)",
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

    const sortColumn = USER_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'user.createdAt';
    const sortDir = query.sortDir === 'ASC' ? 'ASC' : 'DESC';

    qb.orderBy(sortColumn, sortDir)
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();

    return {
      items: rows.map((u) => this.toAdminUserItem(u)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getUserDetail(userId: string): Promise<AdminUserDetailResponse> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const secretMeta =
      user.passwordHash !== undefined
        ? user
        : await this.userRepo.findOne({
            where: { id: userId },
            select: ['id', 'passwordHash'],
          });
    const hasPasswordSet = Boolean(
      secretMeta?.passwordHash && secretMeta.passwordHash.trim().length > 0,
    );

    const [loginRows, comparisons] = await Promise.all([
      this.loginActivityRepo
        .createQueryBuilder('la')
        .where('(la.userId = :userId OR la.email = :email)', {
          userId: user.id,
          email: user.email,
        })
        .orderBy('la.loginTime', 'DESC')
        .take(100)
        .getMany(),
      this.comparisonRepo.find({
        where: { userId: user.id },
        order: { createdAt: 'DESC' },
        take: 50,
      }),
    ]);

    return {
      user: this.toAdminUserItem(user, hasPasswordSet),
      loginHistory: loginRows.map((row) => this.toLoginActivityItem(row)),
      comparisons: comparisons.map((c) => ({
        id: c.id,
        toolType: c.toolType,
        summary: c.summary,
        createdAt: c.createdAt.toISOString(),
      })),
    };
  }

  async listLoginActivity(
    query: LoginActivityQueryDto,
  ): Promise<PaginatedLoginActivity> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const qb = this.loginActivityRepo.createQueryBuilder('la');

    if (query.email) {
      qb.andWhere('la.email ILIKE :email', {
        email: `%${query.email.trim()}%`,
      });
    }

    if (query.eventType && query.eventType !== 'ALL') {
      qb.andWhere('la.eventType = :eventType', { eventType: query.eventType });
    }

    if (query.status === 'SUCCESS') {
      qb.andWhere('la.success = true');
    } else if (query.status === 'FAILED') {
      qb.andWhere('la.success = false');
    }

    if (query.dateFrom) {
      const from = new Date(`${query.dateFrom}T00:00:00.000Z`);
      if (Number.isNaN(from.getTime())) {
        throw new BadRequestException('Invalid dateFrom value.');
      }
      qb.andWhere('la.loginTime >= :from', { from });
    }

    if (query.dateTo) {
      const to = new Date(`${query.dateTo}T23:59:59.999Z`);
      if (Number.isNaN(to.getTime())) {
        throw new BadRequestException('Invalid dateTo value.');
      }
      qb.andWhere('la.loginTime <= :to', { to });
    }

    const activitySortColumn =
      LOGIN_ACTIVITY_SORT_COLUMNS[query.sortBy ?? 'loginTime'] ?? 'la.loginTime';
    const activitySortDir = query.sortDir === 'ASC' ? 'ASC' : 'DESC';

    qb.orderBy(activitySortColumn, activitySortDir)
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();

    return {
      items: rows.map((row) => this.toLoginActivityItem(row)),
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
    if (blocked) {
      user.sessionVersion = (user.sessionVersion ?? 1) + 1;
      user.lastSeen = null;
    }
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

    if (nextRole === UserRole.ADMIN || user.role === UserRole.ADMIN) {
      throw new ForbiddenException(
        'Admin accounts can only be created or removed via npm run seed:admin.',
      );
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

    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException(
        'Admin accounts can only be removed via npm run seed:admin.',
      );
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
      changes: { before: { email: targetEmail, role: user.role }, after: null },
      ipAddress,
    });

    return { message: `Deleted user ${targetEmail}.` };
  }

  async forceLogoutUser(
    actor: SafeUser,
    targetUserId: string,
    ipAddress: string | null,
  ): Promise<{ message: string }> {
    if (actor.id === targetUserId) {
      throw new ForbiddenException(
        'Use the Sign Out button to end your own session.',
      );
    }

    const user = await this.userRepo.findOne({ where: { id: targetUserId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    user.sessionVersion = (user.sessionVersion ?? 1) + 1;
    user.lastSeen = null;
    await this.userRepo.save(user);

    await this.activityService?.recordLogout({
      userId: user.id,
      email: user.email,
      ipAddress,
      userAgent: 'Admin Force Logout',
    });

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'FORCE_LOGOUT_USER',
      entityType: 'user',
      entityId: user.id,
      summary: `Forced sign-out for ${user.email} across all active sessions.`,
      ipAddress,
    });

    return { message: `Signed out all active sessions for ${user.email}.` };
  }

  async resendVerification(
    actor: SafeUser,
    targetUserId: string,
    ipAddress: string | null,
  ): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { id: targetUserId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.emailVerified) {
      throw new BadRequestException(`${user.email} is already email verified.`);
    }

    if (!this.otpService) {
      throw new ServiceUnavailableException(
        'OTP and email service is not available.',
      );
    }

    await this.otpService.issueAndSendOtp({
      userId: user.id,
      purpose: OtpPurpose.VERIFY_ACCOUNT,
      channel: OtpChannel.EMAIL,
      target: user.email,
      requestIp: ipAddress,
    });

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'RESEND_VERIFICATION',
      entityType: 'user',
      entityId: user.id,
      summary: `Sent verification email OTP to ${user.email}.`,
      ipAddress,
    });

    return { message: `Verification email OTP sent to ${user.email}.` };
  }

  async sendPasswordResetLink(
    actor: SafeUser,
    targetUserId: string,
    ipAddress: string | null,
  ): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { id: targetUserId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (!this.otpService) {
      throw new ServiceUnavailableException(
        'OTP and email service is not available.',
      );
    }

    const frontendBase = (
      this.configService?.get<string>('FRONTEND_URL') ||
      this.configService?.get<string>('FRONTEND_ORIGIN') ||
      'http://localhost:5173'
    )
      .split(',')[0]
      .trim()
      .replace(/\/+$/, '');
    const resetUrl = `${frontendBase}/forgot-password?email=${encodeURIComponent(user.email)}&step=otp`;

    await this.otpService.issueAndSendOtp({
      userId: user.id,
      purpose: OtpPurpose.RESET_PASSWORD,
      channel: OtpChannel.EMAIL,
      target: user.email,
      requestIp: ipAddress,
      actionUrl: resetUrl,
      actionLabel: 'Reset CompareX Password',
    });

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'SEND_PASSWORD_RESET',
      entityType: 'user',
      entityId: user.id,
      summary: `Sent password reset link to ${user.email}.`,
      ipAddress,
    });

    return {
      message: `Password reset link and verification code sent to ${user.email}.`,
    };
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
      changes: {
        before: null,
        after: { name: saved.name, type: saved.institutionType, isActive: saved.isActive },
      },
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

    const before = {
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
        before,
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
    return this.toggleBankActive(actor, id, false, ipAddress);
  }

  async restoreBank(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<Bank> {
    return this.toggleBankActive(actor, id, true, ipAddress);
  }

  private async toggleBankActive(
    actor: SafeUser,
    id: string,
    isActive: boolean,
    ipAddress: string | null,
  ): Promise<Bank> {
    const bank = await this.bankRepo.findOne({ where: { id } });
    if (!bank) {
      throw new NotFoundException('Bank not found.');
    }

    const beforeActive = Boolean(bank.isActive);
    bank.isActive = isActive;
    bank.lastUpdated = new Date();
    const saved = await this.bankRepo.save(bank);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: isActive ? 'RESTORE_BANK' : 'DEACTIVATE_BANK',
      entityType: 'bank',
      entityId: saved.id,
      summary: `${isActive ? 'Restored' : 'Deactivated'} bank ${saved.name}.`,
      changes: { before: { isActive: beforeActive }, after: { isActive } },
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
      changes: {
        before: null,
        after: { interestRate: saved.interestRate, isActive: saved.isActive },
      },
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
    const before = {
      interestRate: fd.interestRate,
      minTenureMonths: fd.minTenureMonths,
      maxTenureMonths: fd.maxTenureMonths,
      isActive: fd.isActive,
    };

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
      summary: `Updated FD rate for ${bank.name} (${saved.category}, ${saved.minTenureMonths}-${saved.maxTenureMonths}m): ${before.interestRate}% -> ${saved.interestRate}%.`,
      changes: {
        before,
        after: {
          interestRate: saved.interestRate,
          minTenureMonths: saved.minTenureMonths,
          maxTenureMonths: saved.maxTenureMonths,
          isActive: saved.isActive,
        },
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
    return this.toggleFdActive(actor, id, false, ipAddress);
  }

  async restoreFdProduct(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<FdProduct> {
    return this.toggleFdActive(actor, id, true, ipAddress);
  }

  private async toggleFdActive(
    actor: SafeUser,
    id: string,
    isActive: boolean,
    ipAddress: string | null,
  ): Promise<FdProduct> {
    const fd = await this.fdRepo.findOne({ where: { id } });
    if (!fd) {
      throw new NotFoundException('FD record not found.');
    }

    const beforeActive = Boolean(fd.isActive);
    fd.isActive = isActive;
    if (isActive && fd.expiresAt && fd.expiresAt.getTime() <= Date.now()) {
      fd.expiresAt = null;
    }
    fd.lastUpdated = new Date();
    const saved = await this.fdRepo.save(fd);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: isActive ? 'RESTORE_FD_PRODUCT' : 'DEACTIVATE_FD_PRODUCT',
      entityType: 'fd_product',
      entityId: saved.id,
      summary: `${isActive ? 'Restored' : 'Deactivated'} FD product (${fd.bank.name}, ${fd.category}).`,
      changes: { before: { isActive: beforeActive }, after: { isActive } },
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
      changes: {
        before: null,
        after: { interestRate: saved.interestRate, isActive: saved.isActive },
      },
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
    const before = {
      interestRate: loan.interestRate,
      processingFeePercent: loan.processingFeePercent,
      processingFeeFixed: loan.processingFeeFixed,
      isActive: loan.isActive,
    };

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
      summary: `Updated ${saved.loanType} loan rate for ${bank.name}: ${before.interestRate}% -> ${saved.interestRate}%.`,
      changes: {
        before,
        after: {
          interestRate: saved.interestRate,
          processingFeePercent: saved.processingFeePercent,
          processingFeeFixed: saved.processingFeeFixed,
          isActive: saved.isActive,
        },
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
    return this.toggleLoanActive(actor, id, false, ipAddress);
  }

  async restoreLoanProduct(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<LoanProduct> {
    return this.toggleLoanActive(actor, id, true, ipAddress);
  }

  private async toggleLoanActive(
    actor: SafeUser,
    id: string,
    isActive: boolean,
    ipAddress: string | null,
  ): Promise<LoanProduct> {
    const loan = await this.loanRepo.findOne({ where: { id } });
    if (!loan) {
      throw new NotFoundException('Loan product not found.');
    }

    const beforeActive = Boolean(loan.isActive);
    loan.isActive = isActive;
    if (isActive && loan.expiresAt && loan.expiresAt.getTime() <= Date.now()) {
      loan.expiresAt = null;
    }
    loan.lastUpdated = new Date();
    const saved = await this.loanRepo.save(loan);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: isActive ? 'RESTORE_LOAN_PRODUCT' : 'DEACTIVATE_LOAN_PRODUCT',
      entityType: 'loan_product',
      entityId: saved.id,
      summary: `${isActive ? 'Restored' : 'Deactivated'} ${loan.loanType} loan product (${loan.bank.name}).`,
      changes: { before: { isActive: beforeActive }, after: { isActive } },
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
      cardImageUrl: sanitizeOptionalText(dto.cardImageUrl),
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
      changes: {
        before: null,
        after: { cardName: saved.cardName, annualFee: saved.annualFee, isActive: saved.isActive },
      },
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
    const before = {
      annualFee: card.annualFee,
      maxCashbackRate: card.maxCashbackRate,
      isActive: card.isActive,
    };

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
    card.cardImageUrl =
      dto.cardImageUrl !== undefined
        ? sanitizeOptionalText(dto.cardImageUrl)
        : card.cardImageUrl;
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
        before,
        after: {
          annualFee: saved.annualFee,
          maxCashbackRate: saved.maxCashbackRate,
          isActive: saved.isActive,
        },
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
    return this.toggleCardActive(actor, id, false, ipAddress);
  }

  async restoreCard(
    actor: SafeUser,
    id: string,
    ipAddress: string | null,
  ): Promise<CreditCard> {
    return this.toggleCardActive(actor, id, true, ipAddress);
  }

  private async toggleCardActive(
    actor: SafeUser,
    id: string,
    isActive: boolean,
    ipAddress: string | null,
  ): Promise<CreditCard> {
    const card = await this.cardRepo.findOne({ where: { id } });
    if (!card) {
      throw new NotFoundException('Credit card not found.');
    }

    const beforeActive = Boolean(card.isActive);
    card.isActive = isActive;
    if (isActive && card.expiresAt && card.expiresAt.getTime() <= Date.now()) {
      card.expiresAt = null;
    }
    card.lastUpdated = new Date();
    const saved = await this.cardRepo.save(card);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: isActive ? 'RESTORE_CARD' : 'DEACTIVATE_CARD',
      entityType: 'credit_card',
      entityId: saved.id,
      summary: `${isActive ? 'Restored' : 'Deactivated'} card ${saved.cardName}.`,
      changes: { before: { isActive: beforeActive }, after: { isActive } },
      ipAddress,
    });
    return saved;
  }

  async bulkUpdateBankRates(
    actor: SafeUser,
    dto: BulkUpdateBankRatesDto,
    ipAddress: string | null,
  ): Promise<{ updatedCount: number; bankName: string; productType: 'FD' | 'LOAN' }> {
    const bank = await this.requireBank(dto.bankId);
    if (dto.mode === 'SET' && (dto.value < 0 || dto.value > 100)) {
      throw new BadRequestException('Rate must be between 0 and 100.');
    }

    const parsedVerified =
      dto.lastVerified !== undefined
        ? parseOptionalDateInput(dto.lastVerified)
        : undefined;
    const cleanSource =
      dto.sourceUrl !== undefined ? sanitizeOptionalText(dto.sourceUrl) : undefined;
    const now = new Date();

    if (dto.productType === 'FD') {
      const allBankFds = await this.fdRepo
        .createQueryBuilder('fd')
        .innerJoinAndSelect('fd.bank', 'bank')
        .where('bank.id = :bankId', { bankId: bank.id })
        .getMany();

      const filterVal = dto.categoryOrLoanType?.toUpperCase();
      const targetRows =
        filterVal && filterVal !== 'ALL'
          ? allBankFds.filter((row) => row.category === filterVal)
          : allBankFds;

      if (targetRows.length === 0) {
        throw new BadRequestException(`No FD slabs found for ${bank.name}.`);
      }

      const beforeRates = targetRows.map((r) => ({ id: r.id, rate: r.interestRate }));
      for (const row of targetRows) {
        const nextRate = Number(
          (dto.mode === 'SET' ? dto.value : Number(row.interestRate) + dto.value).toFixed(2),
        );
        if (nextRate < 0 || nextRate > 100) {
          throw new BadRequestException(
            `Resulting rate ${nextRate}% for ${row.category} (${row.minTenureMonths}-${row.maxTenureMonths}m) is outside 0–100%.`,
          );
        }
        row.interestRate = nextRate;
        row.lastUpdated = now;
        if (parsedVerified !== undefined) row.lastVerified = parsedVerified;
        if (cleanSource !== undefined) row.sourceUrl = cleanSource;
      }

      await this.fdRepo.save(targetRows);
      await this.auditLogService.record({
        actorId: actor.id,
        actorEmail: actor.email,
        action: 'BULK_UPDATE_FD_RATES',
        entityType: 'fd_product',
        entityId: bank.id,
        summary: `Bulk updated ${targetRows.length} FD rates for ${bank.name} (${dto.mode} ${dto.value}%).`,
        changes: {
          before: beforeRates,
          after: targetRows.map((r) => ({ id: r.id, rate: r.interestRate })),
        },
        ipAddress,
      });

      return {
        updatedCount: targetRows.length,
        bankName: bank.name,
        productType: 'FD',
      };
    }

    const allBankLoans = await this.loanRepo
      .createQueryBuilder('loan')
      .innerJoinAndSelect('loan.bank', 'bank')
      .where('bank.id = :bankId', { bankId: bank.id })
      .getMany();

    const filterLoan = dto.categoryOrLoanType?.toUpperCase();
    const targetLoans =
      filterLoan && filterLoan !== 'ALL'
        ? allBankLoans.filter((row) => row.loanType === filterLoan)
        : allBankLoans;

    if (targetLoans.length === 0) {
      throw new BadRequestException(`No loan products found for ${bank.name}.`);
    }

    const beforeLoans = targetLoans.map((r) => ({ id: r.id, rate: r.interestRate }));
    for (const row of targetLoans) {
      const nextRate = Number(
        (dto.mode === 'SET' ? dto.value : Number(row.interestRate) + dto.value).toFixed(2),
      );
      if (nextRate < 0 || nextRate > 100) {
        throw new BadRequestException(
          `Resulting rate ${nextRate}% for ${row.loanType} loan is outside 0–100%.`,
        );
      }
      row.interestRate = nextRate;
      row.lastUpdated = now;
      if (parsedVerified !== undefined) row.lastVerified = parsedVerified;
      if (cleanSource !== undefined) row.sourceUrl = cleanSource;
    }

    await this.loanRepo.save(targetLoans);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'BULK_UPDATE_LOAN_RATES',
      entityType: 'loan_product',
      entityId: bank.id,
      summary: `Bulk updated ${targetLoans.length} loan rates for ${bank.name} (${dto.mode} ${dto.value}%).`,
      changes: {
        before: beforeLoans,
        after: targetLoans.map((r) => ({ id: r.id, rate: r.interestRate })),
      },
      ipAddress,
    });

    return {
      updatedCount: targetLoans.length,
      bankName: bank.name,
      productType: 'LOAN',
    };
  }

  async previewRateCsvImport(dto: RateCsvImportDto): Promise<{
    target: 'FD' | 'LOAN';
    totalRows: number;
    validCount: number;
    invalidCount: number;
    rows: Array<{
      rowNumber: number;
      valid: boolean;
      operation: 'CREATE' | 'UPDATE' | 'ERROR';
      summary: string;
      error: string | null;
    }>;
  }> {
    const preview = await this.computeImportPreview(dto);
    return {
      target: preview.target,
      totalRows: preview.totalRows,
      validCount: preview.validCount,
      invalidCount: preview.invalidCount,
      rows: preview.rows.map((r) => ({
        rowNumber: r.rowNumber,
        valid: r.valid,
        operation: r.operation,
        summary: r.summary,
        error: r.error,
      })),
    };
  }

  async commitRateCsvImport(
    actor: SafeUser,
    dto: RateCsvImportDto,
    ipAddress: string | null,
  ): Promise<{ createdCount: number; updatedCount: number; totalSaved: number }> {
    const preview = await this.computeImportPreview(dto);
    if (preview.validCount === 0 || preview.invalidCount > 0) {
      throw new BadRequestException(
        preview.invalidCount > 0
          ? `Fix ${preview.invalidCount} invalid CSV row(s) before committing import.`
          : 'CSV contains no valid rows to import.',
      );
    }

    let createdCount = 0;
    let updatedCount = 0;
    const now = new Date();

    if (preview.target === 'FD') {
      for (const item of preview.rows) {
        if (!item.fdPayload) continue;
        if (item.matchedId) {
          const existing = await this.fdRepo.findOne({ where: { id: item.matchedId } });
          if (existing) {
            Object.assign(existing, item.fdPayload, { lastUpdated: now });
            await this.fdRepo.save(existing);
            updatedCount += 1;
            continue;
          }
        }
        const created = this.fdRepo.create(item.fdPayload);
        await this.fdRepo.save(created);
        createdCount += 1;
      }
    } else {
      for (const item of preview.rows) {
        if (!item.loanPayload) continue;
        if (item.matchedId) {
          const existing = await this.loanRepo.findOne({ where: { id: item.matchedId } });
          if (existing) {
            Object.assign(existing, item.loanPayload, { lastUpdated: now });
            await this.loanRepo.save(existing);
            updatedCount += 1;
            continue;
          }
        }
        const created = this.loanRepo.create(item.loanPayload);
        await this.loanRepo.save(created);
        createdCount += 1;
      }
    }

    const totalSaved = createdCount + updatedCount;
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'CSV_IMPORT_RATES',
      entityType: preview.target === 'FD' ? 'fd_product' : 'loan_product',
      entityId: null,
      summary: `Imported ${totalSaved} ${preview.target} records from CSV (${createdCount} created, ${updatedCount} updated).`,
      changes: {
        before: null,
        after: { target: preview.target, createdCount, updatedCount },
      },
      ipAddress,
    });

    return { createdCount, updatedCount, totalSaved };
  }

  private async computeImportPreview(
    dto: RateCsvImportDto,
  ): Promise<CsvImportPreviewResult> {
    const [banks, existingFds, existingLoans] = await Promise.all([
      this.bankRepo.find(),
      dto.target === 'FD' ? this.listFdProducts() : Promise.resolve([]),
      dto.target === 'LOAN' ? this.listLoanProducts() : Promise.resolve([]),
    ]);

    return buildRateCsvPreview({
      target: dto.target,
      csvText: dto.csvText,
      banks,
      existingFds,
      existingLoans,
    });
  }

  async listAnnouncements(): Promise<Announcement[]> {
    return this.announcementsService.findAll();
  }

  async listComparisonActivity(limit = 500): Promise<AdminComparisonItem[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 1000);
    const rows = await this.comparisonRepo.find({
      order: { createdAt: 'DESC' },
      take: safeLimit,
    });
    const userIds = Array.from(
      new Set(
        rows
          .map((row) => row.userId)
          .filter((id): id is string => Boolean(id)),
      ),
    );
    const userMap = new Map<string, { email: string; name: string }>();
    if (userIds.length > 0) {
      const users = await this.userRepo
        .createQueryBuilder('u')
        .select(['u.id', 'u.email', 'u.name'])
        .where('u.id IN (:...ids)', { ids: userIds })
        .getMany();
      for (const u of users) {
        userMap.set(u.id, { email: u.email, name: u.name });
      }
    }

    return rows.map((row) => {
      const matched = row.userId ? userMap.get(row.userId) : undefined;
      return {
        id: row.id,
        userId: row.userId ?? null,
        userEmail: matched?.email ?? null,
        userName: matched?.name ?? null,
        toolType: row.toolType,
        summary: row.summary,
        createdAt: row.createdAt.toISOString(),
      };
    });
  }

  async listOtpCodes(limit = 500): Promise<AdminOtpMetaItem[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 1000);
    // Deliberately exclude codeHash and mask target so OTP hashes/codes are never exposed.
    const rows = await this.otpRepo
      .createQueryBuilder('otp')
      .select([
        'otp.id',
        'otp.userId',
        'otp.purpose',
        'otp.channel',
        'otp.target',
        'otp.attempts',
        'otp.expiresAt',
        'otp.used',
        'otp.usedAt',
        'otp.requestIp',
        'otp.createdAt',
      ])
      .orderBy('otp.createdAt', 'DESC')
      .take(safeLimit)
      .getMany();

    return rows.map((otp) => ({
      id: otp.id,
      userId: otp.userId ?? null,
      purpose: otp.purpose,
      channel: otp.channel,
      maskedTarget: maskTargetForTable(otp.channel, otp.target),
      attempts: Number(otp.attempts ?? 0),
      expiresAt: otp.expiresAt.toISOString(),
      used: Boolean(otp.used),
      usedAt: otp.usedAt ? otp.usedAt.toISOString() : null,
      requestIp: otp.requestIp ?? null,
      createdAt: otp.createdAt.toISOString(),
    }));
  }

  async listLoginAttempts(limit = 500): Promise<AdminLoginAttemptItem[]> {
    if (!this.attemptRepo) {
      return [];
    }
    const safeLimit = Math.min(Math.max(limit, 1), 1000);
    const rows = await this.attemptRepo.find({
      order: { updatedAt: 'DESC' },
      take: safeLimit,
    });
    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      ipAddress: row.ipAddress ?? null,
      failedAttempts: Number(row.failedAttempts ?? 0),
      lockedUntil: row.lockedUntil ? row.lockedUntil.toISOString() : null,
      lastAttemptAt: row.lastAttemptAt ? row.lastAttemptAt.toISOString() : null,
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async listSiteSettings(): Promise<AdminSiteSettingItem[]> {
    if (!this.siteSettingRepo) {
      return [];
    }
    const rows = await this.siteSettingRepo.find({
      order: { key: 'ASC' },
    });
    return rows.map((row) => ({
      key: row.key,
      value: row.value ?? null,
      updatedBy: row.updatedBy ?? null,
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async getSiteConfig(): Promise<PublicSiteConfig> {
    if (this.homeService) {
      return this.homeService.getSiteConfig();
    }
    return DEFAULT_SITE_CONFIG;
  }

  async updateSiteContent(
    actor: SafeUser,
    dto: UpdateSiteContentDto,
    ipAddress: string | null,
  ): Promise<PublicSiteConfig> {
    if (!this.siteSettingRepo) {
      throw new ServiceUnavailableException('Site settings repository unavailable.');
    }

    const beforeConfig = await this.getSiteConfig();
    const nextContent = {
      heroHeading:
        dto.heroHeading !== undefined
          ? sanitizeOptionalText(dto.heroHeading)
          : beforeConfig.content.heroHeading,
      heroSubtext:
        dto.heroSubtext !== undefined
          ? sanitizeOptionalText(dto.heroSubtext)
          : beforeConfig.content.heroSubtext,
      ratesUpdatedLabel:
        dto.ratesUpdatedLabel !== undefined
          ? sanitizeOptionalText(dto.ratesUpdatedLabel)
          : beforeConfig.content.ratesUpdatedLabel,
      footerDisclaimer:
        dto.footerDisclaimer !== undefined
          ? sanitizeOptionalText(dto.footerDisclaimer) ||
            DEFAULT_SITE_CONFIG.content.footerDisclaimer
          : beforeConfig.content.footerDisclaimer,
      faqs:
        dto.faqs !== undefined
          ? dto.faqs.map((f) => ({
              question: sanitizeText(f.question),
              answer: sanitizeText(f.answer),
            }))
          : beforeConfig.content.faqs,
    };

    await this.siteSettingRepo.save(
      this.siteSettingRepo.create({
        key: SITE_CONTENT_SETTING_KEY,
        value: JSON.stringify(nextContent),
        updatedBy: actor.email,
      }),
    );

    if (dto.ratesUpdatedLabel !== undefined) {
      await this.siteSettingRepo.save(
        this.siteSettingRepo.create({
          key: HOME_VERIFIED_TEXT_SETTING_KEY,
          value: nextContent.ratesUpdatedLabel,
          updatedBy: actor.email,
        }),
      );
    }

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_SITE_CONTENT',
      entityType: 'site_setting',
      entityId: SITE_CONTENT_SETTING_KEY,
      summary: 'Updated public home copy, FAQ items, or footer disclaimer.',
      changes: {
        before: beforeConfig.content,
        after: nextContent,
      },
      ipAddress,
    });

    return this.getSiteConfig();
  }

  async updateSiteVisibility(
    actor: SafeUser,
    dto: UpdateSiteVisibilityDto,
    ipAddress: string | null,
  ): Promise<PublicSiteConfig> {
    if (!this.siteSettingRepo) {
      throw new ServiceUnavailableException('Site settings repository unavailable.');
    }

    const beforeConfig = await this.getSiteConfig();
    const nextVisibility = {
      maintenanceMode: Boolean(dto.maintenanceMode),
      maintenanceMessage: sanitizeText(dto.maintenanceMessage),
      tools: {
        FD: {
          enabled: Boolean(dto.tools.FD.enabled),
          message: sanitizeText(dto.tools.FD.message),
        },
        LOANS: {
          enabled: Boolean(dto.tools.LOANS.enabled),
          message: sanitizeText(dto.tools.LOANS.message),
        },
        CARDS: {
          enabled: Boolean(dto.tools.CARDS.enabled),
          message: sanitizeText(dto.tools.CARDS.message),
        },
        AI_ASSISTANT: {
          enabled: Boolean(dto.tools.AI_ASSISTANT.enabled),
          message: sanitizeText(dto.tools.AI_ASSISTANT.message),
        },
      },
    };

    await this.siteSettingRepo.save(
      this.siteSettingRepo.create({
        key: SITE_VISIBILITY_SETTING_KEY,
        value: JSON.stringify(nextVisibility),
        updatedBy: actor.email,
      }),
    );

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_SITE_VISIBILITY',
      entityType: 'site_setting',
      entityId: SITE_VISIBILITY_SETTING_KEY,
      summary: nextVisibility.maintenanceMode
        ? 'Enabled public maintenance mode.'
        : 'Updated public tool visibility & maintenance settings.',
      changes: {
        before: beforeConfig.visibility,
        after: nextVisibility,
      },
      ipAddress,
    });

    return this.getSiteConfig();
  }

  async uploadMediaImage(
    actor: SafeUser,
    file: UploadedBinaryFile | undefined,
    ipAddress: string | null,
  ): Promise<{ url: string; mime: string; size: number }> {
    const uploaded = await saveValidatedUploadImage(file);
    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPLOAD_MEDIA_IMAGE',
      entityType: 'media_upload',
      entityId: null,
      summary: `Uploaded ${uploaded.mime} image (${uploaded.url}).`,
      changes: {
        before: null,
        after: { url: uploaded.url, mime: uploaded.mime, size: uploaded.size },
      },
      ipAddress,
    });
    return uploaded;
  }

  async getHomeVerifiedSetting(): Promise<{
    verifiedText: string | null;
    updatedBy: string | null;
    updatedAt: string | null;
  }> {
    if (!this.siteSettingRepo) {
      return { verifiedText: null, updatedBy: null, updatedAt: null };
    }
    const existing = await this.siteSettingRepo.findOne({
      where: { key: HOME_VERIFIED_TEXT_SETTING_KEY },
    });
    return {
      verifiedText: existing?.value ?? null,
      updatedBy: existing?.updatedBy ?? null,
      updatedAt: existing?.updatedAt ? existing.updatedAt.toISOString() : null,
    };
  }

  async updateHomeVerifiedSetting(
    actor: SafeUser,
    dto: UpdateHomeVerifiedTextDto,
    ipAddress: string | null,
  ): Promise<{
    verifiedText: string | null;
    updatedBy: string | null;
    updatedAt: string | null;
  }> {
    if (!this.siteSettingRepo) {
      throw new ServiceUnavailableException('Site settings repository unavailable.');
    }

    const existing = await this.siteSettingRepo.findOne({
      where: { key: HOME_VERIFIED_TEXT_SETTING_KEY },
    });
    const beforeValue = existing?.value ?? null;
    const nextValue = sanitizeOptionalText(dto.verifiedText);

    const record = this.siteSettingRepo.create({
      key: HOME_VERIFIED_TEXT_SETTING_KEY,
      value: nextValue,
      updatedBy: actor.email,
    });
    const saved = await this.siteSettingRepo.save(record);

    await this.auditLogService.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'UPDATE_SITE_SETTING',
      entityType: 'site_setting',
      entityId: HOME_VERIFIED_TEXT_SETTING_KEY,
      summary: nextValue
        ? `Updated home "last verified" badge text.`
        : 'Reset home "last verified" badge text to automatic date.',
      changes: {
        before: { verifiedText: beforeValue },
        after: { verifiedText: nextValue },
      },
      ipAddress,
    });

    return {
      verifiedText: saved.value ?? null,
      updatedBy: saved.updatedBy ?? null,
      updatedAt: saved.updatedAt ? saved.updatedAt.toISOString() : null,
    };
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
      changes: { before: null, after: { title: created.title, type: created.type } },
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
      changes: { before: null, after: { title: updated.title, isActive: updated.isActive } },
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
      changes: { before: { id }, after: null },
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
          'u.lastLogin',
          'u.lastSeen',
          'u.totalLogins',
          'u.passwordChangedAt',
          'u.createdAt',
        ])
        .addSelect('u.passwordHash')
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
            'Password Set',
            'Password Last Changed',
            'Blocked',
            'Last Login',
            'Last Seen',
            'Online Now',
            'Total Logins',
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
            u.passwordHash && u.passwordHash.trim().length > 0 ? 'Yes' : 'No',
            u.passwordChangedAt ?? '',
            Boolean(u.isBlocked),
            u.lastLogin ?? '',
            u.lastSeen ?? '',
            u.lastSeen && Date.now() - u.lastSeen.getTime() <= ONLINE_WINDOW_MS
              ? 'Yes'
              : 'No',
            u.totalLogins ?? 0,
            u.createdAt,
          ]),
        ),
      };
    }

    if (table === 'login-activity') {
      const rows = await this.loginActivityRepo.find({
        order: { loginTime: 'DESC' },
        take: 1000,
      });

      return {
        filename: 'comparex-login-activity.csv',
        csv: buildCsvDocument(
          [
            'ID',
            'User ID',
            'Email',
            'Event Type',
            'Login Time',
            'Logout Time',
            'IP Address',
            'Browser / Device',
            'Success',
            'Failure Reason',
          ],
          rows.map((r) => [
            r.id,
            r.userId ?? '',
            r.email,
            r.eventType,
            r.loginTime,
            r.logoutTime ?? '',
            r.ipAddress ?? '',
            r.browserDevice ?? '',
            r.success,
            r.failureReason ?? '',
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
          ['ID', 'Actor Email', 'Action', 'Entity Type', 'Entity ID', 'Summary', 'Changes', 'IP', 'Created At'],
          logs.map((a) => [
            a.id,
            a.actorEmail,
            a.action,
            a.entityType,
            a.entityId ?? '',
            a.summary,
            a.changes ? JSON.stringify(a.changes) : '',
            a.ipAddress ?? '',
            a.createdAt,
          ]),
        ),
      };
    }

    if (table === 'rewards') {
      const cards = await this.listCards();
      return {
        filename: 'comparex-card-rewards.csv',
        csv: buildCsvDocument(
          [
            'Card ID',
            'Bank',
            'Card Name',
            'Tier',
            'Best Category',
            'Max Cashback (%)',
            'Annual Fee',
            'Food (%)',
            'Fuel (%)',
            'Shopping (%)',
            'Travel (%)',
            'Other (%)',
            'Monthly Cap',
            'Food Cap',
            'Fuel Cap',
            'Shopping Cap',
            'Travel Cap',
            'Other Cap',
            'Active',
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
            c.foodRewardCap ?? '',
            c.fuelRewardCap ?? '',
            c.shoppingRewardCap ?? '',
            c.travelRewardCap ?? '',
            c.otherRewardCap ?? '',
            c.isActive,
          ]),
        ),
      };
    }

    if (table === 'announcements') {
      const items = await this.listAnnouncements();
      return {
        filename: 'comparex-announcements.csv',
        csv: buildCsvDocument(
          ['ID', 'Title', 'Message', 'Type', 'Active', 'Starts At', 'Ends At', 'Created At'],
          items.map((item) => [
            item.id,
            item.title,
            item.message,
            item.type,
            item.isActive,
            item.startsAt ?? '',
            item.endsAt ?? '',
            item.createdAt,
          ]),
        ),
      };
    }

    if (table === 'comparison-activity') {
      const items = await this.listComparisonActivity(1000);
      return {
        filename: 'comparex-comparison-activity.csv',
        csv: buildCsvDocument(
          ['ID', 'User Email', 'Tool', 'Summary', 'Created At'],
          items.map((item) => [
            item.id,
            item.userEmail ?? 'Guest',
            item.toolType,
            item.summary,
            item.createdAt,
          ]),
        ),
      };
    }

    if (table === 'otp-codes') {
      const items = await this.listOtpCodes(1000);
      return {
        filename: 'comparex-otp-metadata.csv',
        csv: buildCsvDocument(
          ['ID', 'User ID', 'Purpose', 'Channel', 'Target (Masked)', 'Attempts', 'Used', 'Expires At', 'Request IP', 'Created At'],
          items.map((item) => [
            item.id,
            item.userId ?? '',
            item.purpose,
            item.channel,
            item.maskedTarget,
            item.attempts,
            item.used,
            item.expiresAt,
            item.requestIp ?? '',
            item.createdAt,
          ]),
        ),
      };
    }

    if (table === 'login-attempts') {
      const items = await this.listLoginAttempts(1000);
      return {
        filename: 'comparex-admin-login-attempts.csv',
        csv: buildCsvDocument(
          ['ID', 'Email', 'IP Address', 'Failed Attempts', 'Locked Until', 'Last Attempt', 'Updated At'],
          items.map((item) => [
            item.id,
            item.email,
            item.ipAddress ?? '',
            item.failedAttempts,
            item.lockedUntil ?? '',
            item.lastAttemptAt ?? '',
            item.updatedAt,
          ]),
        ),
      };
    }

    if (table === 'site-settings') {
      const items = await this.listSiteSettings();
      return {
        filename: 'comparex-site-settings.csv',
        csv: buildCsvDocument(
          ['Key', 'Value', 'Updated By', 'Updated At'],
          items.map((item) => [
            item.key,
            item.value ?? '',
            item.updatedBy ?? '',
            item.updatedAt,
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
      throw new BadRequestException(
        `Minimum ${label} cannot exceed maximum ${label}.`,
      );
    }
  }

  private toAdminUserItem(u: User, hasPasswordOverride?: boolean): AdminUserItem {
    const passwordSet =
      hasPasswordOverride ??
      Boolean(u.passwordHash && u.passwordHash.trim().length > 0);
    const lastSeenDate =
      u.lastSeen instanceof Date
        ? u.lastSeen
        : u.lastSeen
          ? new Date(u.lastSeen)
          : null;
    const isOnline = Boolean(
      lastSeenDate &&
        !Number.isNaN(lastSeenDate.getTime()) &&
        Date.now() - lastSeenDate.getTime() <= ONLINE_WINDOW_MS,
    );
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
      lastLogin: u.lastLogin ? u.lastLogin.toISOString() : null,
      lastSeen:
        lastSeenDate && !Number.isNaN(lastSeenDate.getTime())
          ? lastSeenDate.toISOString()
          : null,
      isOnline,
      totalLogins: Number(u.totalLogins ?? 0),
      passwordSet,
      passwordChangedAt: u.passwordChangedAt
        ? u.passwordChangedAt.toISOString()
        : null,
      createdAt: u.createdAt.toISOString(),
    };
  }

  private toLoginActivityItem(row: LoginActivity): LoginActivityItem {
    return {
      id: row.id,
      userId: row.userId ?? null,
      email: row.email,
      eventType: row.eventType,
      loginTime: row.loginTime.toISOString(),
      logoutTime: row.logoutTime ? row.logoutTime.toISOString() : null,
      ipAddress: row.ipAddress ?? null,
      browserDevice: row.browserDevice ?? null,
      success: Boolean(row.success),
      failureReason: row.failureReason ?? null,
    };
  }
}
