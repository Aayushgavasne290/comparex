import {
  ExecutionContext,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { SERVER_BOOT_ID } from '../auth/auth-session';
import { OtpChannel, OtpPurpose } from '../auth/otp-code.entity';
import { OtpService } from '../auth/otp.service';
import { User, UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { AdminAuthService } from './admin-auth.service';
import { AdminLoginAttempt } from './admin-login-attempt.entity';
import { AuditLogService } from './audit-log.service';
import {
  ADMIN_ACCESS_TOKEN_COOKIE,
  AdminGuard,
} from './guards/admin.guard';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('Admin Security & Auth (Step 2)', () => {
  const adminUser = {
    id: 'admin-1',
    name: 'Root Admin',
    email: 'root@comparex.com',
    phoneNumber: null,
    emailVerified: true,
    phoneVerified: false,
    passwordHash: '$2b$10$hash',
    role: UserRole.ADMIN,
    isBlocked: false,
    blockedAt: null,
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
  } as User;

  const standardUser = {
    ...adminUser,
    id: 'user-1',
    email: 'user@comparex.com',
    role: UserRole.USER,
  } as User;

  const mockAttemptRepo = {
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => v),
    update: jest.fn(),
  };

  const mockUsersService = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    toSafeUser: jest.fn((u: User) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phoneNumber: u.phoneNumber,
      emailVerified: u.emailVerified,
      phoneVerified: u.phoneVerified,
      role: u.role,
      createdAt: u.createdAt,
    })),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn(),
  };

  const mockOtpService = {
    issueAndSendOtp: jest.fn(),
    verifyOtp: jest.fn(),
  };

  const mockAuditLogService = {
    record: jest.fn(),
  };

  let adminAuthService: AdminAuthService;
  let adminGuard: AdminGuard;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AdminAuthService,
        AdminGuard,
        {
          provide: getRepositoryToken(AdminLoginAttempt),
          useValue: mockAttemptRepo,
        },
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: OtpService, useValue: mockOtpService },
        { provide: AuditLogService, useValue: mockAuditLogService },
      ],
    }).compile();

    adminAuthService = moduleRef.get(AdminAuthService);
    adminGuard = moduleRef.get(AdminGuard);
  });

  function createContext(cookies: Record<string, string>) {
    const request: { cookies: Record<string, string>; user?: unknown } = {
      cookies,
    };
    const response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    };
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ExecutionContext;
    return { context, request, response };
  }

  it('blocks non-admin DB users on /api/admin/* with 404 even if JWT was valid', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: standardUser.id,
      sessionType: 'ADMIN',
      bootId: SERVER_BOOT_ID,
    });
    mockUsersService.findById.mockResolvedValue(standardUser);

    const { context, response } = createContext({
      [ADMIN_ACCESS_TOKEN_COOKIE]: 'token',
    });

    await expect(adminGuard.canActivate(context)).rejects.toThrow(
      NotFoundException,
    );
    expect(response.clearCookie).toHaveBeenCalled();
  });

  it('allows DB-verified ADMIN and refreshes 30-min sliding session cookie', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: adminUser.id,
      sessionType: 'ADMIN',
      bootId: SERVER_BOOT_ID,
    });
    mockUsersService.findById.mockResolvedValue(adminUser);
    mockJwtService.signAsync.mockResolvedValue('refreshed-admin-token');

    const { context, request, response } = createContext({
      [ADMIN_ACCESS_TOKEN_COOKIE]: 'valid-admin-token',
    });

    await expect(adminGuard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toMatchObject({ id: adminUser.id, role: UserRole.ADMIN });
    expect(response.cookie).toHaveBeenCalledWith(
      ADMIN_ACCESS_TOKEN_COOKIE,
      'refreshed-admin-token',
      expect.objectContaining({ httpOnly: true, maxAge: 30 * 60 * 1000 }),
    );
  });

  it('requires email OTP after valid admin password and locks after 5 failed attempts', async () => {
    mockAttemptRepo.findOne.mockResolvedValue(null);
    mockUsersService.findByEmail.mockResolvedValue(adminUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    mockOtpService.issueAndSendOtp.mockResolvedValue({
      expiresInSeconds: 300,
      cooldownSeconds: 45,
    });
    mockJwtService.signAsync.mockResolvedValue('challenge-jwt');

    const challenge = await adminAuthService.startLogin(
      { email: adminUser.email, password: 'AdminPass1' },
      '127.0.0.1',
    );
    expect(mockOtpService.issueAndSendOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: adminUser.id,
        purpose: OtpPurpose.ADMIN_LOGIN,
        channel: OtpChannel.EMAIL,
        target: adminUser.email,
      }),
    );
    expect(challenge.challengeToken).toBe('challenge-jwt');

    // Simulate 5th failed login attempt -> triggers 15-minute lockout
    mockAttemptRepo.findOne.mockResolvedValue({
      attemptKey: `${adminUser.email}|127.0.0.1`,
      email: adminUser.email,
      failedAttempts: 4,
      lockedUntil: null,
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      adminAuthService.startLogin(
        { email: adminUser.email, password: 'WrongPassword' },
        '127.0.0.1',
      ),
    ).rejects.toThrow(HttpException);
    expect(mockAttemptRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        failedAttempts: 5,
        lockedUntil: expect.any(Date),
      }),
    );
  });

  it('issues 30m admin session token and writes audit log on valid Email OTP', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: adminUser.id,
      purpose: 'ADMIN_OTP_CHALLENGE',
      bootId: SERVER_BOOT_ID,
    });
    mockUsersService.findById.mockResolvedValue(adminUser);
    mockAttemptRepo.findOne.mockResolvedValue(null);
    mockOtpService.verifyOtp.mockResolvedValue({ id: 'otp-1' });
    mockJwtService.signAsync.mockResolvedValue('admin-session-jwt');

    const res = await adminAuthService.verifyOtp(
      { challengeToken: 'challenge-jwt', otp: '654321' },
      '127.0.0.1',
    );

    expect(res.admin.role).toBe(UserRole.ADMIN);
    expect(res.accessToken).toBe('admin-session-jwt');
    expect(mockAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ADMIN_LOGIN', entityId: adminUser.id }),
    );
  });

  it('rejects normal users attempting /api/admin/auth/login', async () => {
    mockAttemptRepo.findOne.mockResolvedValue(null);
    mockUsersService.findByEmail.mockResolvedValue(standardUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    await expect(
      adminAuthService.startLogin(
        { email: standardUser.email, password: 'UserPass1' },
        '127.0.0.1',
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rate-limits excessive requests from the same IP across attempts', async () => {
    mockAttemptRepo.findOne.mockResolvedValue(null);
    mockUsersService.findByEmail.mockResolvedValue(null);

    for (let i = 0; i < 15; i += 1) {
      await expect(
        adminAuthService.startLogin(
          { email: `probe${i}@example.com`, password: 'WrongPassword' },
          '192.168.1.99',
        ),
      ).rejects.toThrow(UnauthorizedException);
    }

    await expect(
      adminAuthService.startLogin(
        { email: 'probe16@example.com', password: 'WrongPassword' },
        '192.168.1.99',
      ),
    ).rejects.toThrow(HttpException);
  });

  it('allows the second team admin to authenticate and enter Email OTP 2FA', async () => {
    const secondAdmin = {
      ...adminUser,
      id: 'admin-2',
      name: 'Team Admin 2',
      email: 'partner@comparex.com',
      passwordHash: '$2b$12$hash2',
    } as User;

    mockAttemptRepo.findOne.mockResolvedValue(null);
    mockUsersService.findByEmail.mockResolvedValue(secondAdmin);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    mockOtpService.issueAndSendOtp.mockResolvedValue({
      expiresInSeconds: 300,
      cooldownSeconds: 45,
    });
    mockJwtService.signAsync.mockResolvedValue('challenge-jwt-2');

    const challenge = await adminAuthService.startLogin(
      { email: 'partner@comparex.com', password: 'PartnerPass1' },
      '127.0.0.1',
    );
    expect(challenge.challengeToken).toBe('challenge-jwt-2');
    expect(mockOtpService.issueAndSendOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: secondAdmin.id,
        target: 'partner@comparex.com',
        purpose: OtpPurpose.ADMIN_LOGIN,
      }),
    );
  });
});
