import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { User, UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  const mockDate = new Date('2026-12-05T10:00:00.000Z');

  const createMockUser = (overrides: Partial<User> = {}): User =>
    ({
      id: 'user-uuid-123',
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      passwordHash: '$2b$10$hashedpassword',
      role: UserRole.USER,
      createdAt: mockDate,
      normalizeEmail: jest.fn(),
      ...overrides,
    }) as User;

  beforeEach(async () => {
    const mockUsersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      toSafeUser: jest.fn((user: User) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })),
    };

    const mockJwtService = {
      signAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);

    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user, hash password with 10 rounds, and return safe user + JWT', async () => {
      const createdUser = createMockUser();
      usersService.findByEmail.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedpassword');
      usersService.create.mockResolvedValue(createdUser);
      jwtService.signAsync.mockResolvedValue('signed-jwt-token');

      const result = await authService.register({
        name: '  Aarav Sharma  ',
        email: '  Aarav@Example.COM  ',
        password: 'Password123',
      });

      expect(usersService.findByEmail).toHaveBeenCalledWith('aarav@example.com');
      expect(bcrypt.hash).toHaveBeenCalledWith('Password123', 10);
      expect(usersService.create).toHaveBeenCalledWith({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        passwordHash: '$2b$10$hashedpassword',
        role: UserRole.USER,
      });
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: createdUser.id,
        role: UserRole.USER,
      });
      expect(result).toEqual({
        user: {
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
          role: UserRole.USER,
          createdAt: mockDate,
        },
        accessToken: 'signed-jwt-token',
      });
      expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
    });

    it('should throw ConflictException (409) when email already exists', async () => {
      usersService.findByEmail.mockResolvedValue(createMockUser());

      await expect(
        authService.register({
          name: 'Aarav Sharma',
          email: 'aarav@example.com',
          password: 'Password123',
        }),
      ).rejects.toThrow(ConflictException);

      expect(bcrypt.hash).not.toHaveBeenCalled();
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

      expect(usersService.findByEmail).toHaveBeenCalledWith('aarav@example.com', true);
      expect(bcrypt.compare).toHaveBeenCalledWith('Password123', existingUser.passwordHash);
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: existingUser.id,
        role: UserRole.USER,
      });
      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.user.email).toBe('aarav@example.com');
      expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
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

      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException with generic message when email does not exist', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'missing@example.com',
          password: 'Password123',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));

      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(jwtService.signAsync).not.toHaveBeenCalled();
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

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 'admin-uuid-1',
        role: UserRole.ADMIN,
      });
      expect(result.user.role).toBe(UserRole.ADMIN);
    });
  });

  describe('Auth DTO transforms and validation', () => {
    it('should trim name and lowercase email on RegisterDto', async () => {
      const dto = plainToInstance(RegisterDto, {
        name: '  Priya Nair  ',
        email: '  Priya@CompareX.COM  ',
        password: 'Password1',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.name).toBe('Priya Nair');
      expect(dto.email).toBe('priya@comparex.com');
    });

    it('should reject weak passwords and invalid emails on RegisterDto and LoginDto', async () => {
      const badRegister = plainToInstance(RegisterDto, {
        name: 'A',
        email: 'not-an-email',
        password: 'onlyletters',
      });
      const badLogin = plainToInstance(LoginDto, {
        email: '  Admin@CompareX.com ',
        password: '',
      });

      const registerErrors = await validate(badRegister);
      const loginErrors = await validate(badLogin);

      expect(registerErrors.length).toBeGreaterThanOrEqual(3);
      expect(badLogin.email).toBe('admin@comparex.com');
      expect(loginErrors.length).toBeGreaterThanOrEqual(1);
    });
  });
});
