import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { User, UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { SERVER_BOOT_ID, THIRTY_DAYS_JWT_EXPIRY } from './auth-session';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { OtpChannel, OtpCode, OtpPurpose } from './otp-code.entity';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let otpRepository: {
    update: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
  };

  const mockDate = new Date('2026-12-05T10:00:00.000Z');

  const createMockUser = (overrides: Partial<User> = {}): User =>
    ({
      id: 'user-uuid-123',
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      phoneNumber: '+919876543210',
      passwordHash: '$2b$10$hashedpassword',
      role: UserRole.USER,
      createdAt: mockDate,
      normalizeEmail: jest.fn(),
      ...overrides,
    }) as User;

  const sha256 = (value: string) =>
    crypto.createHash('sha256').update(value).digest('hex');

  beforeEach(async () => {
    const mockUsersService = {
      findByEmail: jest.fn(),
      findByPhoneNumber: jest.fn(),
      findByEmailOrPhone: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updatePassword: jest.fn(),
      toSafeUser: jest.fn((user: User) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber ?? null,
        role: user.role,
        createdAt: user.createdAt,
      })),
    };

    const mockJwtService = {
      signAsync: jest.fn(),
    };

    const mockConfigService = {
      get: jest.fn().mockReturnValue('development'),
    };

    otpRepository = {
      update: jest.fn(),
      create: jest.fn((data) => ({ id: 'otp-uuid-1', ...data })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: getRepositoryToken(OtpCode), useValue: otpRepository },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);

    jest.clearAllMocks();
  });

  describe('registration OTPs & register', () => {
    it('should issue both email and mobile OTPs before registration', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);

      const result = await authService.requestRegistrationOtps({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        phoneNumber: '+91 98765 43210',
        password: 'Password123',
      });

      expect(usersService.findByEmail).toHaveBeenCalledWith('aarav@example.com');
      expect(usersService.findByPhoneNumber).toHaveBeenCalledWith(
        '+919876543210',
      );
      expect(result.devEmailOtp).toMatch(/^\d{6}$/);
      expect(result.devPhoneOtp).toMatch(/^\d{6}$/);
    });

    it('should throw ConflictException when mobile number already exists', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(createMockUser());

      await expect(
        authService.requestRegistrationOtps({
          name: 'Aarav Sharma',
          email: 'new@example.com',
          phoneNumber: '+919876543210',
          password: 'Password123',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should verify both OTPs, hash password with 10 rounds, and create user', async () => {
      const createdUser = createMockUser();
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);

      otpRepository.findOne.mockImplementation(async ({ where }) => {
        if (where.purpose === OtpPurpose.REGISTER_EMAIL) {
          return {
            id: 'otp-email',
            purpose: OtpPurpose.REGISTER_EMAIL,
            channel: OtpChannel.EMAIL,
            target: 'aarav@example.com',
            codeHash: sha256('111222'),
            attempts: 0,
            expiresAt: new Date(Date.now() + 60_000),
            usedAt: null,
          } as OtpCode;
        }
        return {
          id: 'otp-phone',
          purpose: OtpPurpose.REGISTER_PHONE,
          channel: OtpChannel.PHONE,
          target: '+919876543210',
          codeHash: sha256('333444'),
          attempts: 0,
          expiresAt: new Date(Date.now() + 60_000),
          usedAt: null,
        } as OtpCode;
      });

      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedpassword');
      usersService.create.mockResolvedValue(createdUser);
      jwtService.signAsync.mockResolvedValue('signed-jwt-token');

      const result = await authService.register({
        name: '  Aarav Sharma  ',
        email: '  Aarav@Example.COM  ',
        phoneNumber: '+919876543210',
        password: 'Password123',
        emailOtp: '111222',
        phoneOtp: '333444',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('Password123', 10);
      expect(usersService.create).toHaveBeenCalledWith({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        phoneNumber: '+919876543210',
        passwordHash: '$2b$10$hashedpassword',
        role: UserRole.USER,
      });
      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.user.phoneNumber).toBe('+919876543210');
    });

    it('should reject registration when mobile OTP is wrong', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByPhoneNumber.mockResolvedValue(null);

      otpRepository.findOne.mockImplementation(async ({ where }) => {
        if (where.purpose === OtpPurpose.REGISTER_EMAIL) {
          return {
            id: 'otp-email',
            purpose: OtpPurpose.REGISTER_EMAIL,
            target: 'aarav@example.com',
            codeHash: sha256('111222'),
            attempts: 0,
            expiresAt: new Date(Date.now() + 60_000),
            usedAt: null,
          } as OtpCode;
        }
        return {
          id: 'otp-phone',
          purpose: OtpPurpose.REGISTER_PHONE,
          target: '+919876543210',
          codeHash: sha256('333444'),
          attempts: 0,
          expiresAt: new Date(Date.now() + 60_000),
          usedAt: null,
        } as OtpCode;
      });

      await expect(
        authService.register({
          name: 'Aarav Sharma',
          email: 'aarav@example.com',
          phoneNumber: '+919876543210',
          password: 'Password123',
          emailOtp: '111222',
          phoneOtp: '999999',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(usersService.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should log in successfully with valid credentials and return safe user + JWT', async () => {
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

    it('should throw UnauthorizedException with generic message when password is wrong', async () => {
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

    it('should include ADMIN role in JWT payload when an admin logs in', async () => {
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
        },
        undefined,
      );
      expect(result.user.role).toBe(UserRole.ADMIN);
    });

    it('should issue a 30-day JWT without server boot binding when rememberMe is true', async () => {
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
        },
        { expiresIn: THIRTY_DAYS_JWT_EXPIRY },
      );
      expect(result.accessToken).toBe('long-lived-jwt');
    });
  });

  describe('forgot password OTP flow', () => {
    it('should generate reset OTP for mobile or email', async () => {
      const existingUser = createMockUser();
      usersService.findByEmailOrPhone.mockResolvedValue({
        user: existingUser,
        channel: 'PHONE',
        target: '+919876543210',
      });

      const result = await authService.requestResetOtp({
        identifier: '+919876543210',
      });

      expect(result.channel).toBe(OtpChannel.PHONE);
      expect(result.maskedTarget).toBe('*********3210');
      expect(result.devOtp).toMatch(/^\d{6}$/);
    });

    it('should verify reset OTP before password change and reset password', async () => {
      const existingUser = createMockUser();
      usersService.findByEmailOrPhone.mockResolvedValue({
        user: existingUser,
        channel: 'EMAIL',
        target: 'aarav@example.com',
      });
      otpRepository.findOne.mockResolvedValue({
        id: 'otp-reset-1',
        userId: existingUser.id,
        purpose: OtpPurpose.RESET_PASSWORD,
        channel: OtpChannel.EMAIL,
        target: 'aarav@example.com',
        codeHash: sha256('998877'),
        attempts: 0,
        expiresAt: new Date(Date.now() + 60_000),
        usedAt: null,
      } as OtpCode);

      const verified = await authService.verifyResetOtp({
        identifier: 'aarav@example.com',
        otp: '998877',
      });
      expect(verified.valid).toBe(true);

      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$newpasswordhash');
      const reset = await authService.resetPasswordWithOtp({
        identifier: 'aarav@example.com',
        otp: '998877',
        newPassword: 'NewPassword1',
      });

      expect(usersService.updatePassword).toHaveBeenCalledWith(
        existingUser.id,
        '$2b$10$newpasswordhash',
      );
      expect(reset.message).toContain('Password reset successfully');
    });
  });

  describe('Auth DTO transforms and validation', () => {
    it('should trim name, lowercase email, and require valid phoneNumber on RegisterDto', async () => {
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

    it('should reject missing phoneNumber, weak passwords, and invalid emails', async () => {
      const badRegister = plainToInstance(RegisterDto, {
        name: 'A',
        email: 'not-an-email',
        phoneNumber: '',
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
});
