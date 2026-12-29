import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { UserRole } from '../users/user.entity';
import { ACCESS_TOKEN_COOKIE, THIRTY_DAYS_IN_MS } from './auth-session';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(),
  cert: jest.fn(),
}));

jest.mock('firebase-admin/auth', () => ({
  getAuth: jest.fn(() => ({ verifyIdToken: jest.fn() })),
}));

describe('AuthController', () => {
  const mockAuthService = {
    login: jest.fn(),
    register: jest.fn(),
  } as unknown as jest.Mocked<AuthService>;

  const mockConfigService = {
    get: jest.fn().mockReturnValue('development'),
  } as unknown as ConfigService;

  let controller: AuthController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AuthController(mockAuthService, mockConfigService);
  });

  function createResponseMock() {
    return {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as unknown as Response;
  }

  it('sets a session cookie without maxAge when rememberMe is unchecked', async () => {
    mockAuthService.login.mockResolvedValue({
      user: {
        id: 'u1',
        name: 'Aarav',
        email: 'aarav@example.com',
        phoneNumber: '+919876543210',
        emailVerified: true,
        phoneVerified: false,
        role: UserRole.USER,
        createdAt: new Date('2026-12-20T00:00:00.000Z'),
      },
      accessToken: 'session-jwt',
    });
    const res = createResponseMock();

    await controller.login(
      { email: 'aarav@example.com', password: 'Password123', rememberMe: false },
      res,
    );

    expect(res.cookie).toHaveBeenCalledWith(
      ACCESS_TOKEN_COOKIE,
      'session-jwt',
      expect.not.objectContaining({ maxAge: expect.any(Number) }),
    );
  });

  it('sets a 30-day persistent cookie when rememberMe is checked', async () => {
    mockAuthService.login.mockResolvedValue({
      user: {
        id: 'u1',
        name: 'Aarav',
        email: 'aarav@example.com',
        phoneNumber: '+919876543210',
        emailVerified: true,
        phoneVerified: false,
        role: UserRole.USER,
        createdAt: new Date('2026-12-20T00:00:00.000Z'),
      },
      accessToken: 'remembered-jwt',
    });
    const res = createResponseMock();

    await controller.login(
      { email: 'aarav@example.com', password: 'Password123', rememberMe: true },
      res,
    );

    expect(res.cookie).toHaveBeenCalledWith(
      ACCESS_TOKEN_COOKIE,
      'remembered-jwt',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: THIRTY_DAYS_IN_MS,
      }),
    );
  });
});
