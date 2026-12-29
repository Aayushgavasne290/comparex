import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ActivityService } from '../activity/activity.service';
import { ComparisonActivity } from '../activity/comparison-activity.entity';
import { LoginActivity } from '../activity/login-activity.entity';
import { AnnouncementsService } from '../announcements/announcements.service';
import { OtpChannel, OtpCode, OtpPurpose } from '../auth/otp-code.entity';
import { OtpService } from '../auth/otp.service';
import { Bank, BankInstitutionType } from '../banks/bank.entity';
import { CreditCard } from '../cards/credit-card.entity';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';
import { HomeService } from '../home/home.service';
import { DEFAULT_SITE_CONFIG } from '../home/site-config.types';
import { SiteSetting } from '../home/site-setting.entity';
import { LoanProduct, LoanType } from '../loans/loan-product.entity';
import { SafeUser, User, UserRole } from '../users/user.entity';
import { AdminLoginAttempt } from './admin-login-attempt.entity';
import { AdminSecurityMiddleware } from './admin-security.middleware';
import { AdminService, buildCsvDocument, escapeCsvCell } from './admin.service';
import { AuditLogService } from './audit-log.service';
import { SaveFdProductDto, SaveLoanProductDto } from './dto/admin-data.dto';
import { detectValidatedImageType } from './image-upload.util';

describe('AdminService, DTO Validation & Security Middleware (Steps 3-4)', () => {
  const actor: SafeUser = {
    id: 'admin-1',
    name: 'Admin',
    email: 'admin@comparex.com',
    phoneNumber: null,
    emailVerified: true,
    phoneVerified: false,
    role: UserRole.ADMIN,
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
  };

  const makeQb = () => ({
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    getMany: jest.fn().mockResolvedValue([]),
  });

  const mockUserRepo = {
    count: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(async (u) => u),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(makeQb),
  };
  const mockOtpRepo = {
    delete: jest.fn(),
    createQueryBuilder: jest.fn(makeQb),
  };
  const mockBankRepo = {
    count: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ id: 'bank-1', ...v })),
  };
  const mockFdRepo = {
    count: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ id: 'fd-1', ...v })),
    createQueryBuilder: jest.fn(makeQb),
  };
  const mockLoanRepo = {
    count: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ id: 'loan-1', ...v })),
    createQueryBuilder: jest.fn(makeQb),
  };
  const mockCardRepo = {
    count: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ id: 'card-1', ...v })),
    createQueryBuilder: jest.fn(makeQb),
  };
  const mockLoginActivityRepo = {
    count: jest.fn().mockResolvedValue(0),
    find: jest.fn().mockResolvedValue([]),
    createQueryBuilder: jest.fn(() => ({
      ...makeQb(),
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
    })),
  };
  const mockComparisonRepo = {
    find: jest.fn().mockResolvedValue([]),
    createQueryBuilder: jest.fn(() => ({
      ...makeQb(),
      select: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
    })),
  };
  const mockAnnouncementsService = {
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const mockAuditLogService = {
    record: jest.fn(),
    findRecent: jest.fn().mockResolvedValue([]),
  };
  const mockOtpService = {
    issueAndSendOtp: jest.fn().mockResolvedValue({
      expiresInSeconds: 300,
      cooldownSeconds: 45,
    }),
  };
  const mockConfigService = {
    get: jest.fn(() => 'http://localhost:5173'),
  };
  const mockSiteSettingRepo = {
    findOne: jest.fn().mockResolvedValue(null),
    find: jest.fn().mockResolvedValue([]),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ ...v, updatedAt: new Date('2026-12-29T10:00:00.000Z') })),
  };
  const mockAttemptRepo = {
    find: jest.fn().mockResolvedValue([]),
  };
  const mockHomeService = {
    getSiteConfig: jest.fn().mockResolvedValue(DEFAULT_SITE_CONFIG),
  };
  const mockActivityService = {
    recordLogout: jest.fn(),
  };

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockHomeService.getSiteConfig.mockResolvedValue(DEFAULT_SITE_CONFIG);
    const moduleRef = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: getRepositoryToken(OtpCode), useValue: mockOtpRepo },
        { provide: getRepositoryToken(Bank), useValue: mockBankRepo },
        { provide: getRepositoryToken(FdProduct), useValue: mockFdRepo },
        { provide: getRepositoryToken(LoanProduct), useValue: mockLoanRepo },
        { provide: getRepositoryToken(CreditCard), useValue: mockCardRepo },
        { provide: getRepositoryToken(LoginActivity), useValue: mockLoginActivityRepo },
        { provide: getRepositoryToken(ComparisonActivity), useValue: mockComparisonRepo },
        { provide: AnnouncementsService, useValue: mockAnnouncementsService },
        { provide: AuditLogService, useValue: mockAuditLogService },
        { provide: OtpService, useValue: mockOtpService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: getRepositoryToken(SiteSetting), useValue: mockSiteSettingRepo },
        { provide: getRepositoryToken(AdminLoginAttempt), useValue: mockAttemptRepo },
        { provide: HomeService, useValue: mockHomeService },
        { provide: ActivityService, useValue: mockActivityService },
      ],
    }).compile();

    service = moduleRef.get(AdminService);
  });

  it('rejects out-of-range rates and negative fees via DTO validation', async () => {
    const badFd = plainToInstance(SaveFdProductDto, {
      bankId: '11111111-1111-4111-8111-111111111111',
      category: CustomerCategory.REGULAR,
      minTenureMonths: 12,
      maxTenureMonths: 24,
      interestRate: 120,
      sourceUrl: 'javascript:alert(1)',
    });
    const fdErrors = await validate(badFd);
    expect(fdErrors.map((e) => e.property)).toEqual(
      expect.arrayContaining(['interestRate', 'sourceUrl']),
    );

    const badLoan = plainToInstance(SaveLoanProductDto, {
      bankId: '11111111-1111-4111-8111-111111111111',
      loanType: LoanType.HOME,
      minAmount: 100000,
      maxAmount: 5000000,
      minTenureMonths: 12,
      maxTenureMonths: 240,
      interestRate: -2,
      processingFeePercent: 0,
      processingFeeFixed: -500,
      minCibilScore: 700,
    });
    const loanErrors = await validate(badLoan);
    expect(loanErrors.map((e) => e.property)).toEqual(
      expect.arrayContaining(['interestRate', 'processingFeeFixed']),
    );
  });

  it('updates FD rate with audit log and blocks invalid tenure ranges', async () => {
    const bank = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'HDFC Bank',
      institutionType: BankInstitutionType.PRIVATE_BANK,
    } as Bank;

    mockBankRepo.findOne.mockResolvedValue(bank);
    mockFdRepo.findOne.mockResolvedValue({
      id: 'fd-1',
      bank,
      category: CustomerCategory.REGULAR,
      minTenureMonths: 12,
      maxTenureMonths: 24,
      interestRate: 6.6,
      compoundingPerYear: 4,
      isActive: true,
    });

    const updated = await service.updateFdProduct(
      actor,
      'fd-1',
      {
        bankId: bank.id,
        category: CustomerCategory.REGULAR,
        minTenureMonths: 12,
        maxTenureMonths: 24,
        interestRate: 7.4,
        compoundingPerYear: 4,
        isActive: true,
        lastVerified: '2026-12-26T00:00:00.000Z',
        sourceUrl: 'https://www.hdfcbank.com',
      },
      '127.0.0.1',
    );

    expect(updated.interestRate).toBe(7.4);
    expect(updated.lastVerified).toBeInstanceOf(Date);
    expect(mockAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE_FD_PRODUCT',
        actorEmail: actor.email,
      }),
    );

    await expect(
      service.createFdProduct(
        actor,
        {
          bankId: bank.id,
          category: CustomerCategory.REGULAR,
          minTenureMonths: 36,
          maxTenureMonths: 12,
          interestRate: 7.0,
        },
        '127.0.0.1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents self-block, self-demotion, and self-deletion by admins', async () => {
    await expect(
      service.setUserBlocked(actor, actor.id, true, '127.0.0.1'),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.setUserRole(actor, actor.id, UserRole.USER, '127.0.0.1'),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.deleteUser(actor, actor.id, '127.0.0.1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('neutralizes CSV formula injection and properly quotes cells', () => {
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    const doc = buildCsvDocument(['Name', 'Email'], [['Alice', 'alice@example.com']]);
    expect(doc).toBe('Name,Email\r\nAlice,alice@example.com');
  });

  it('sets noindex headers and blocks cross-site CSRF origins in AdminSecurityMiddleware', () => {
    const middleware = new AdminSecurityMiddleware();
    const headers: Record<string, string> = {};
    const res = {
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
    } as never;

    const next = jest.fn();
    middleware.use(
      { method: 'GET', headers: {} } as never,
      res,
      next,
    );
    expect(headers['X-Robots-Tag']).toContain('noindex');
    expect(headers['X-Robots-Tag']).toContain('nofollow');
    expect(next).toHaveBeenCalled();

    expect(() =>
      middleware.use(
        { method: 'POST', headers: { origin: 'https://evil.example.com' } } as never,
        res,
        jest.fn(),
      ),
    ).toThrow(ForbiddenException);
  });

  it('returns overview activeUsersToday/failedLoginsToday, user detail, and login-activity CSV', async () => {
    mockUserRepo.count.mockResolvedValueOnce(12).mockResolvedValueOnce(3);
    mockBankRepo.count.mockResolvedValue(17);
    mockFdRepo.count.mockResolvedValue(90);
    mockLoanRepo.count.mockResolvedValue(15);
    mockCardRepo.count.mockResolvedValue(10);
    mockBankRepo.find.mockResolvedValue([]);
    mockFdRepo.find.mockResolvedValue([]);
    mockLoanRepo.find.mockResolvedValue([]);
    mockCardRepo.find.mockResolvedValue([]);

    const overview = await service.getOverview();
    expect(overview.totalUsers).toBe(12);
    expect(overview.newSignupsThisWeek).toBe(3);
    expect(typeof overview.activeUsersToday).toBe('number');
    expect(typeof overview.failedLoginsToday).toBe('number');

    mockUserRepo.findOne.mockResolvedValue({
      id: 'u-detail',
      name: 'Neha',
      email: 'neha@example.com',
      phoneNumber: '+919876543210',
      emailVerified: true,
      phoneVerified: true,
      role: UserRole.USER,
      isBlocked: false,
      blockedAt: null,
      lastLogin: new Date('2026-12-26T10:00:00.000Z'),
      totalLogins: 4,
      passwordHash: '$2b$12$example',
      passwordChangedAt: new Date('2026-12-10T10:00:00.000Z'),
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
    });

    const detail = await service.getUserDetail('u-detail');
    expect(detail.user.totalLogins).toBe(4);
    expect(detail.user.passwordSet).toBe(true);
    expect(detail.user.passwordChangedAt).toBe('2026-12-10T10:00:00.000Z');
    expect((detail.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();

    const csv = await service.exportTableCsv('login-activity');
    expect(csv.filename).toBe('comparex-login-activity.csv');
    expect(csv.csv).toContain('Event Type,Login Time,Logout Time');
  });

  it('caps admins at two, sends password reset link safely, and updates home verified text', async () => {
    mockUserRepo.findOne.mockResolvedValue({
      id: 'u-2',
      name: 'Ravi',
      email: 'ravi@example.com',
      role: UserRole.USER,
    });
    mockUserRepo.count.mockResolvedValue(2);

    await expect(
      service.setUserRole(actor, 'u-2', UserRole.ADMIN, '127.0.0.1'),
    ).rejects.toThrow(ForbiddenException);

    const resetRes = await service.sendPasswordResetLink(
      actor,
      'u-2',
      '127.0.0.1',
    );
    expect(resetRes.message).toContain('ravi@example.com');
    expect(mockOtpService.issueAndSendOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u-2',
        purpose: OtpPurpose.RESET_PASSWORD,
        channel: OtpChannel.EMAIL,
        target: 'ravi@example.com',
        actionUrl: expect.stringContaining('/forgot-password?email=ravi%40example.com'),
      }),
    );
    expect(mockAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'SEND_PASSWORD_RESET', entityId: 'u-2' }),
    );

    const settingRes = await service.updateHomeVerifiedSetting(
      actor,
      { verifiedText: '<b>Verified 29 Dec 2026</b>' },
      '127.0.0.1',
    );
    expect(settingRes.verifiedText).toBe('bVerified 29 Dec 2026/b');
    expect(mockAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'UPDATE_SITE_SETTING' }),
    );
  });

  it('supports restore, CSV preview/commit, image magic-byte check, force logout, and admin deletion protection', async () => {
    const expiredFd = {
      id: 'fd-exp',
      bank: { id: 'b1', name: 'HDFC Bank' },
      category: CustomerCategory.REGULAR,
      isActive: false,
      expiresAt: new Date('2020-01-01T00:00:00.000Z'),
    } as FdProduct;
    mockFdRepo.findOne.mockResolvedValue(expiredFd);
    const restored = await service.restoreFdProduct(actor, 'fd-exp', '127.0.0.1');
    expect(restored.isActive).toBe(true);
    expect(restored.expiresAt).toBeNull();

    // CSV preview rejects unknown banks or invalid rates before saving anything
    mockBankRepo.find.mockResolvedValue([
      { id: 'b1', name: 'HDFC Bank', shortName: 'HDFC Bank' },
    ]);
    const preview = await service.previewRateCsvImport({
      target: 'FD',
      csvText: [
        'bank,category,min_tenure_months,max_tenure_months,interest_rate',
        'HDFC Bank,REGULAR,12,24,7.25',
        'HDFC Bank,SENIOR,12,24,150',
      ].join('\n'),
    });
    expect(preview.validCount).toBe(1);
    expect(preview.invalidCount).toBe(1);
    await expect(
      service.commitRateCsvImport(
        actor,
        {
          target: 'FD',
          csvText:
            'bank,category,min_tenure_months,max_tenure_months,interest_rate\nHDFC Bank,REGULAR,12,24,150',
        },
        '127.0.0.1',
      ),
    ).rejects.toThrow(BadRequestException);

    // Server validates PNG/JPG/WebP magic bytes and blocks SVG/HTML payloads
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1,
    ]);
    expect(detectValidatedImageType(pngHeader)).toEqual({
      ext: '.png',
      mime: 'image/png',
    });
    expect(() =>
      detectValidatedImageType(Buffer.from('<svg onload=alert(1)></svg>')),
    ).toThrow(BadRequestException);

    // Cannot delete another ADMIN account via UI/API
    mockUserRepo.findOne.mockResolvedValue({
      id: 'admin-2',
      email: 'partner@comparex.com',
      role: UserRole.ADMIN,
    });
    await expect(
      service.deleteUser(actor, 'admin-2', '127.0.0.1'),
    ).rejects.toThrow(ForbiddenException);

    // Force logout bumps sessionVersion, clears lastSeen, and writes audit + activity log
    const activeUser = {
      id: 'user-active',
      email: 'neha@example.com',
      role: UserRole.USER,
      sessionVersion: 1,
      lastSeen: new Date(),
    } as User;
    mockUserRepo.findOne.mockResolvedValue(activeUser);
    const logoutRes = await service.forceLogoutUser(
      actor,
      'user-active',
      '127.0.0.1',
    );
    expect(logoutRes.message).toContain('neha@example.com');
    expect(activeUser.sessionVersion).toBe(2);
    expect(activeUser.lastSeen).toBeNull();
    expect(mockActivityService.recordLogout).toHaveBeenCalled();
  });
});
