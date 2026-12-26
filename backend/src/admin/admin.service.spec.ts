import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AnnouncementsService } from '../announcements/announcements.service';
import { OtpCode } from '../auth/otp-code.entity';
import { Bank, BankInstitutionType } from '../banks/bank.entity';
import { CreditCard } from '../cards/credit-card.entity';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';
import { LoanProduct, LoanType } from '../loans/loan-product.entity';
import { SafeUser, User, UserRole } from '../users/user.entity';
import { AdminSecurityMiddleware } from './admin-security.middleware';
import { AdminService, buildCsvDocument, escapeCsvCell } from './admin.service';
import { AuditLogService } from './audit-log.service';
import { SaveFdProductDto, SaveLoanProductDto } from './dto/admin-data.dto';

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
  const mockOtpRepo = { delete: jest.fn() };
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

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: getRepositoryToken(OtpCode), useValue: mockOtpRepo },
        { provide: getRepositoryToken(Bank), useValue: mockBankRepo },
        { provide: getRepositoryToken(FdProduct), useValue: mockFdRepo },
        { provide: getRepositoryToken(LoanProduct), useValue: mockLoanRepo },
        { provide: getRepositoryToken(CreditCard), useValue: mockCardRepo },
        { provide: AnnouncementsService, useValue: mockAnnouncementsService },
        { provide: AuditLogService, useValue: mockAuditLogService },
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
});
