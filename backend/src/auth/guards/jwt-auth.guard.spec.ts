import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../../users/user.entity';
import { UsersService } from '../../users/users.service';
import { ACCESS_TOKEN_COOKIE, SERVER_BOOT_ID } from '../auth-session';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const mockJwtService = {
    verifyAsync: jest.fn(),
  } as unknown as jest.Mocked<JwtService>;

  const mockUsersService = {
    findById: jest.fn(),
    toSafeUser: jest.fn((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    })),
  } as unknown as jest.Mocked<UsersService>;

  let guard: JwtAuthGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new JwtAuthGuard(mockJwtService, mockUsersService);
  });

  function createContext(token?: string) {
    const request: { cookies: Record<string, string>; user?: unknown } = {
      cookies: token ? { [ACCESS_TOKEN_COOKIE]: token } : {},
    };
    const clearCookie = jest.fn();
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ clearCookie }),
      }),
    } as unknown as ExecutionContext;
    return { context, request, clearCookie };
  }

  it('rejects non-remembered token from a previous server boot and clears cookie', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      role: UserRole.USER,
      rememberMe: false,
      bootId: 'old-boot-id',
    });

    const { context, clearCookie } = createContext('old-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(clearCookie).toHaveBeenCalledWith(
      ACCESS_TOKEN_COOKIE,
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
  });

  it('allows non-remembered token matching current SERVER_BOOT_ID', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      role: UserRole.USER,
      rememberMe: false,
      bootId: SERVER_BOOT_ID,
    });
    mockUsersService.findById.mockResolvedValue({
      id: 'user-1',
      name: 'Aarav',
      email: 'aarav@example.com',
      role: UserRole.USER,
    } as never);

    const { context, request } = createContext('valid-session-token');

    const allowed = await guard.canActivate(context);
    expect(allowed).toBe(true);
    expect(request.user).toEqual({
      id: 'user-1',
      name: 'Aarav',
      email: 'aarav@example.com',
      role: UserRole.USER,
    });
  });

  it('allows 30-day remembered token even when bootId does not match', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      role: UserRole.USER,
      rememberMe: true,
    });
    mockUsersService.findById.mockResolvedValue({
      id: 'user-1',
      name: 'Aarav',
      email: 'aarav@example.com',
      role: UserRole.USER,
    } as never);

    const { context } = createContext('remembered-30d-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('rejects token with stale sessionVersion after admin force logout', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      role: UserRole.USER,
      rememberMe: true,
      sv: 1,
    });
    mockUsersService.findById.mockResolvedValue({
      id: 'user-1',
      name: 'Aarav',
      email: 'aarav@example.com',
      role: UserRole.USER,
      sessionVersion: 2,
    } as never);

    const { context, clearCookie } = createContext('revoked-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(clearCookie).toHaveBeenCalledWith(
      ACCESS_TOKEN_COOKIE,
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
  });
});
