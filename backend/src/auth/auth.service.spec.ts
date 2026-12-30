import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FirebaseAuthService } from '../notifications/firebase-auth.service';
import { DEFAULT_AVATAR_CONFIG } from '../users/identity.types';
import { User, UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { SERVER_BOOT_ID, THIRTY_DAYS_JWT_EXPIRY } from './auth-session';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { OtpChannel, OtpPurpose } from './otp-code.entity';
import { OtpService } from './otp.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(),
  cert: jest.fn(),
}));

jest.mock('firebase-admin/auth', () => ({
  getAuth: jest.fn(() => ({ verifyIdToken: jest.fn() })),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let otpService: jest.Mocked<OtpService>;
  let firebaseAuthService: jest.Mocked<FirebaseAuthService>;

  const mockDate = new Date('2026-12-05T10:00:00.000Z');

  const createMockUser = (overrides: Partial<User> = {}): User =>
    ({
      id: 'user-uuid-123',
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      phoneNumber: '+919876543210',
      emailVerified: true,
      phoneVerified: false,
      passwordHash: '$2b$10$hashedpassword',
      role: UserRole.USER,
      createdAt: mockDate,
      normalizeEmail: jest.fn(),
      ...overrides,
    }) as User;

  beforeEach(async () => {
    const mockUsersService = {
      findByEmail: jest.fn(),
      findByPhoneNumber: jest.fn(),
      findByEmailOrPhone: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      markVerified: jest.fn(),
      updatePassword: jest.fn(),
      isDisplayNameTaken: jest.fn().mockResolvedValue(false),
      updateProfile: jest.fn(),
      toSafeUser: jest.fn((user: User) => ({
        id: user.id,
        name: user.name,
        displayName: user.displayName ?? null,
        persona: user.persona ?? null,
        avatarConfig: user.avatarConfig ?? null,
        email: user.email,
        phoneNumber: user.phoneNumber ?? null,
        emailVerified: Boolean(user.emailVerified),
        phoneVerified: Boolean(user.phoneVerified),
        role: user.role,
        createdAt: user.createdAt,
      })),
    };

    const mockJwtService = {
      signAsync: jest.fn(),
    };

    const mockOtpService = {
      getExpiryMinutes: jest.fn().mockReturnValue(5),
      getCooldownSeconds: jest.fn().mockReturnValue(45),
      issueAndSendOtp: jest.fn().mockResolvedValue({
        expiresInSeconds: 300,
        cooldownSeconds: 45,
      }),
      enforceResetProbeRateLimit: jest.fn().mockResolvedValue(undefined),
      verifyOtp: jest.fn().mockResolvedValue({ id: 'otp-1' }),
    };

    const mockFirebaseAuthService = {
      isConfigured: jest.fn().mockReturnValue(true),
      verifyPhoneIdToken: jest.fn().mockResolvedValue('+919876543210'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: OtpService, useValue: mockOtpService },
        { provide: FirebaseAuthService, useValue: mockFirebaseAuthService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
    otpService = module.get(OtpService);
    firebaseAuthService = module.get(FirebaseAuthService);

    jest.clearAllMocks();
  });

  describe('registration OTPs & register', () => {
    it('prepares Firebase SMS OTP flow for phone signup without returning any OTP field', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);

      const result = await authService.requestRegistrationOtp(
        {
          name: 'Aarav Sharma',
          email: 'aarav@example.com',
          phoneNumber: '+91 98765 43210',
          password: 'Password123',
          channel: OtpChannel.PHONE,
        },
        '10.0.0.1',
      );

      expect(firebaseAuthService.isConfigured).toHaveBeenCalled();
      expect(otpService.issueAndSendOtp).not.toHaveBeenCalled();
      expect(result).not.toHaveProperty('devEmailOtp');
      expect(result).not.toHaveProperty('devPhoneOtp');
      expect(result).not.toHaveProperty('devOtp');
      expect(result.channel).toBe(OtpChannel.PHONE);
      expect(result.deliveryMode).toBe('FIREBASE');
    });

    it('issues backend email OTP for email signup', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);

      const result = await authService.requestRegistrationOtp(
        {
          name: 'Aarav Sharma',
          email: 'aarav@example.com',
          phoneNumber: '+91 98765 43210',
          password: 'Password123',
          channel: OtpChannel.EMAIL,
        },
        '10.0.0.1',
      );

      expect(otpService.issueAndSendOtp).toHaveBeenCalledWith({
        userId: null,
        purpose: OtpPurpose.SIGNUP,
        channel: OtpChannel.EMAIL,
        target: 'aarav@example.com',
        requestIp: '10.0.0.1',
      });
      expect(result.deliveryMode).toBe('EMAIL');
    });

    it('throws ServiceUnavailableException on phone signup when Firebase is unconfigured', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);
      firebaseAuthService.isConfigured.mockReturnValue(false);

      await expect(
        authService.requestRegistrationOtp({
          name: 'Aarav Sharma',
          email: 'aarav@example.com',
          phoneNumber: '+919876543210',
          password: 'Password123',
          channel: OtpChannel.PHONE,
        }),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('throws ConflictException when mobile number already exists', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(createMockUser());

      await expect(
        authService.requestRegistrationOtp({
          name: 'Aarav Sharma',
          email: 'new@example.com',
          phoneNumber: '+919876543210',
          password: 'Password123',
          channel: OtpChannel.EMAIL,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('verifies signup OTP via OtpService, hashes password, and marks chosen channel verified', async () => {
      const createdUser = createMockUser();
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedpassword');
      usersService.create.mockResolvedValue(createdUser);
      jwtService.signAsync.mockResolvedValue('signed-jwt-token');

      const result = await authService.register({
        name: '  Aarav Sharma  ',
        email: '  Aarav@Example.COM  ',
        phoneNumber: '+919876543210',
        password: 'Password123',
        channel: OtpChannel.EMAIL,
        otp: '111222',
      });

      expect(otpService.verifyOtp).toHaveBeenCalledWith({
        target: 'aarav@example.com',
        purpose: OtpPurpose.SIGNUP,
        code: '111222',
        consume: true,
      });
      expect(bcrypt.hash).toHaveBeenCalledWith('Password123', 12);
      expect(usersService.create).toHaveBeenCalledWith({
        name: 'Aarav Sharma',
        displayName: null,
        persona: null,
        avatarConfig: DEFAULT_AVATAR_CONFIG,
        email: 'aarav@example.com',
        phoneNumber: '+919876543210',
        emailVerified: true,
        phoneVerified: false,
        passwordHash: '$2b$10$hashedpassword',
        role: UserRole.USER,
      });
      expect(result.accessToken).toBe('signed-jwt-token');
    });

    it('does not create user if signup OTP verification fails', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);
      otpService.verifyOtp.mockRejectedValue(
        new BadRequestException('Invalid OTP. 4 attempts remaining.'),
      );

      await expect(
        authService.register({
          name: 'Aarav Sharma',
          email: 'aarav@example.com',
          phoneNumber: '+919876543210',
          password: 'Password123',
          channel: OtpChannel.EMAIL,
          otp: '999999',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(usersService.create).not.toHaveBeenCalled();
    });

    it('creates verified phone user using Firebase ID token on PHONE signup', async () => {
      const createdUser = createMockUser({
        emailVerified: false,
        phoneVerified: true,
      });
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedpassword');
      usersService.create.mockResolvedValue(createdUser);
      jwtService.signAsync.mockResolvedValue('firebase-signup-jwt');

      const result = await authService.register({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        phoneNumber: '+919876543210',
        password: 'Password123',
        channel: OtpChannel.PHONE,
        firebaseIdToken: 'valid-firebase-token',
      });

      expect(firebaseAuthService.verifyPhoneIdToken).toHaveBeenCalledWith(
        'valid-firebase-token',
        '+919876543210',
      );
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          emailVerified: false,
          phoneVerified: true,
          role: UserRole.USER,
        }),
      );
      expect(result.accessToken).toBe('firebase-signup-jwt');
    });

    it('always enforces USER role even if an injected payload includes ADMIN', async () => {
      const createdUser = createMockUser({ role: UserRole.USER });
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedpassword');
      usersService.create.mockResolvedValue(createdUser);
      jwtService.signAsync.mockResolvedValue('signed-jwt-token');

      const maliciousPayload = {
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        phoneNumber: '+919876543210',
        password: 'Password123',
        channel: OtpChannel.EMAIL,
        otp: '123456',
        role: UserRole.ADMIN,
      } as unknown as Parameters<AuthService['register']>[0];

      await authService.register(maliciousPayload);

      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({ role: UserRole.USER }),
      );
    });
  });

  describe('login', () => {
    it('rejects blocked users from logging in', async () => {
      const blockedUser = createMockUser({ isBlocked: true });
      usersService.findByEmail.mockResolvedValue(blockedUser);

      await expect(
        authService.login({
          email: 'aarav@example.com',
          password: 'Password123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
    it('logs in successfully with valid credentials and returns safe user + JWT', async () => {
      const existingUser = createMockUser();
      usersService.findByEmail.mockResolvedValue(existingUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.signAsync.mockResolvedValue('signed-jwt-token');

      const result = await authService.login({
        email: 'AARAV@Example.com',
        password: 'Password123',
      });

      expect(usersService.findByEmail).toHaveBeenCalledWith(
        'aarav@example.com',
        true,
      );
      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.user.email).toBe('aarav@example.com');
    });

    it('throws UnauthorizedException with generic message when password is wrong', async () => {
      const existingUser = createMockUser();
      usersService.findByEmail.mockResolvedValue(existingUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        authService.login({
          email: 'aarav@example.com',
          password: 'WrongPassword1',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
    });

    it('includes ADMIN role in JWT payload with session bootId by default', async () => {
      const adminUser = createMockUser({
        id: 'admin-uuid-1',
        email: 'admin@comparex.com',
        role: UserRole.ADMIN,
      });
      usersService.findByEmail.mockResolvedValue(adminUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.signAsync.mockResolvedValue('admin-jwt-token');

      const result = await authService.login({
        email: 'admin@comparex.com',
        password: 'AdminPassword1',
      });

      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          sub: 'admin-uuid-1',
          role: UserRole.ADMIN,
          rememberMe: false,
          bootId: SERVER_BOOT_ID,
          sv: 1,
        },
        undefined,
      );
      expect(result.user.role).toBe(UserRole.ADMIN);
    });

    it('issues a 30-day JWT without server boot binding when rememberMe is true', async () => {
      const existingUser = createMockUser();
      usersService.findByEmail.mockResolvedValue(existingUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.signAsync.mockResolvedValue('long-lived-jwt');

      const result = await authService.login({
        email: 'aarav@example.com',
        password: 'Password123',
        rememberMe: true,
      });

      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          sub: 'user-uuid-123',
          role: UserRole.USER,
          rememberMe: true,
          sv: 1,
        },
        { expiresIn: THIRTY_DAYS_JWT_EXPIRY },
      );
      expect(result.accessToken).toBe('long-lived-jwt');
    });
  });

  describe('forgot password OTP flow', () => {
    it('returns the exact same generic response whether or not the account exists', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      const unknownRes = await authService.requestResetOtp(
        { identifier: 'missing@gmail.com', channel: OtpChannel.EMAIL },
        '10.0.0.1',
      );

      usersService.findByEmail.mockResolvedValue(createMockUser());
      const knownRes = await authService.requestResetOtp(
        { identifier: 'aarav@example.com', channel: OtpChannel.EMAIL },
        '10.0.0.2',
      );

      expect(unknownRes.message).toBe(knownRes.message);
      expect(unknownRes).not.toHaveProperty('devOtp');
      expect(knownRes).not.toHaveProperty('devOtp');
      expect(otpService.enforceResetProbeRateLimit).toHaveBeenCalledWith('10.0.0.1');
      expect(otpService.issueAndSendOtp).toHaveBeenCalledTimes(1);
    });

    it('verifies reset OTP without consuming, then consumes on password reset', async () => {
      const existingUser = createMockUser();
      usersService.findByEmail.mockResolvedValue(existingUser);

      const verified = await authService.verifyResetOtp({
        identifier: 'aarav@example.com',
        otp: '998877',
      });
      expect(verified.valid).toBe(true);
      expect(otpService.verifyOtp).toHaveBeenCalledWith({
        target: 'aarav@example.com',
        purpose: OtpPurpose.RESET_PASSWORD,
        code: '998877',
        consume: false,
      });

      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$newpasswordhash');
      const reset = await authService.resetPasswordWithOtp({
        identifier: 'aarav@example.com',
        otp: '998877',
        newPassword: 'NewPassword1',
      });

      expect(otpService.verifyOtp).toHaveBeenLastCalledWith({
        target: 'aarav@example.com',
        purpose: OtpPurpose.RESET_PASSWORD,
        code: '998877',
        consume: true,
      });
      expect(usersService.updatePassword).toHaveBeenCalledWith(
        existingUser.id,
        '$2b$10$newpasswordhash',
      );
      expect(reset.message).toContain('Password reset successfully');
    });
  });

  describe('account verification OTP flow', () => {
    it('prepares Firebase SMS OTP flow and updates phoneVerified via Firebase ID token', async () => {
      const user = createMockUser({ phoneNumber: null, phoneVerified: false });
      const verifiedUser = createMockUser({
        phoneNumber: '+919876543210',
        phoneVerified: true,
      });
      usersService.findById.mockResolvedValue(user);
      usersService.findByPhoneNumber.mockResolvedValue(null);
      usersService.markVerified.mockResolvedValue(verifiedUser);

      const reqRes = await authService.requestAccountVerificationOtp(
        user.id,
        { channel: OtpChannel.PHONE, phoneNumber: '+919876543210' },
        '10.0.0.5',
      );

      expect(firebaseAuthService.isConfigured).toHaveBeenCalled();
      expect(reqRes.deliveryMode).toBe('FIREBASE');

      const confirmRes = await authService.confirmAccountVerification(user.id, {
        channel: OtpChannel.PHONE,
        phoneNumber: '+919876543210',
        firebaseIdToken: 'firebase-verify-token',
      });

      expect(firebaseAuthService.verifyPhoneIdToken).toHaveBeenCalledWith(
        'firebase-verify-token',
        '+919876543210',
      );
      expect(usersService.markVerified).toHaveBeenCalledWith(user.id, {
        phoneVerified: true,
        phoneNumber: '+919876543210',
      });
      expect(confirmRes.user.phoneVerified).toBe(true);
    });
  });

  describe('Auth DTO transforms and validation', () => {
    it('trims name, lowercases email, and enforces E.164 phoneNumber on RegisterDto', async () => {
      const dto = plainToInstance(RegisterDto, {
        name: '  Priya Nair  ',
        email: '  Priya@CompareX.COM  ',
        phoneNumber: '+91 98765 43210',
        password: 'Password1',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.name).toBe('Priya Nair');
      expect(dto.email).toBe('priya@comparex.com');
      expect(dto.phoneNumber).toBe('+919876543210');
    });

    it('rejects non-E.164 phoneNumber without + prefix, weak passwords, and invalid emails', async () => {
      const badRegister = plainToInstance(RegisterDto, {
        name: 'A',
        email: 'not-an-email',
        phoneNumber: '9876543210',
        password: 'onlyletters',
      });
      const badLogin = plainToInstance(LoginDto, {
        email: '  Admin@CompareX.com ',
        password: '',
      });

      const registerErrors = await validate(badRegister);
      const loginErrors = await validate(badLogin);

      expect(registerErrors.length).toBeGreaterThanOrEqual(4);
      expect(badLogin.email).toBe('admin@comparex.com');
      expect(loginErrors.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('CompareX identity profile endpoints', () => {
    it('rejects duplicate or offensive display names and updates valid identity config', async () => {
      const existingUser = createMockUser();
      usersService.findById.mockResolvedValue(existingUser);
      usersService.isDisplayNameTaken.mockResolvedValue(true);

      await expect(
        authService.updateProfile(existingUser.id, {
          displayName: 'Taken Name',
        }),
      ).rejects.toThrow(ConflictException);

      usersService.isDisplayNameTaken.mockResolvedValue(false);
      usersService.updateProfile.mockResolvedValue(
        createMockUser({
          displayName: 'Smart Saver Aarav',
          persona: 'SAVER',
        }),
      );

      const updated = await authService.updateProfile(existingUser.id, {
        displayName: '  Smart Saver Aarav ',
        persona: 'SAVER',
      });
      expect(updated.user.displayName).toBe('Smart Saver Aarav');
      expect(updated.user.persona).toBe('SAVER');

      const badCheck = await authService.checkDisplayNameAvailability(
        'fuck',
        existingUser.id,
      );
      expect(badCheck.valid).toBe(false);
    });
  });
});
