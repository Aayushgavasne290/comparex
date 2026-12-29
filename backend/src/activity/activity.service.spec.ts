import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ActivityService, parseBrowserDevice } from './activity.service';
import { ComparisonActivity } from './comparison-activity.entity';
import { LoginActivity } from './login-activity.entity';

describe('ActivityService (Step 2)', () => {
  const mockLoginRepo = {
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ id: 'act-1', ...v })),
    findOne: jest.fn(),
  };

  const mockComparisonRepo = {
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ id: 'cmp-1', ...v })),
  };

  let service: ActivityService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ActivityService,
        { provide: getRepositoryToken(LoginActivity), useValue: mockLoginRepo },
        {
          provide: getRepositoryToken(ComparisonActivity),
          useValue: mockComparisonRepo,
        },
      ],
    }).compile();

    service = moduleRef.get(ActivityService);
  });

  it('parses common User-Agent headers without storing raw scripts', () => {
    expect(
      parseBrowserDevice(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      ),
    ).toBe('Chrome on Windows');
    expect(
      parseBrowserDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1'),
    ).toBe('Safari on iOS');
  });

  it('records failed login attempts with reason and closes session logoutTime cleanly', async () => {
    await service.recordAuthEvent({
      userId: null,
      email: 'USER@Example.com',
      eventType: 'LOGIN',
      ipAddress: '127.0.0.1',
      userAgent: 'Mozilla/5.0 Firefox/120.0 Windows',
      success: false,
      failureReason: 'Invalid credentials',
    });

    expect(mockLoginRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@example.com',
        eventType: 'LOGIN',
        success: false,
        failureReason: 'Invalid credentials',
        browserDevice: 'Firefox on Windows',
      }),
    );

    const openRow = {
      id: 'act-open',
      userId: 'u-1',
      eventType: 'LOGIN',
      success: true,
      logoutTime: null,
    };
    mockLoginRepo.findOne.mockResolvedValue(openRow);

    await service.recordLogout({
      userId: 'u-1',
      email: 'user@example.com',
      ipAddress: '127.0.0.1',
    });

    expect(openRow.logoutTime).toBeInstanceOf(Date);
    expect(mockLoginRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'LOGOUT', success: true }),
    );
  });
});
