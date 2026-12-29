import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';
import { HomeService } from './home.service';
import { SiteSetting } from './site-setting.entity';

describe('HomeService', () => {
  const mockGetMany = jest.fn();
  const mockQueryBuilder = {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    getMany: mockGetMany,
  };

  const mockFdRepo = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
  };

  const mockDataSource = {
    query: jest.fn(),
  };

  const mockSiteSettingRepo = {
    findOne: jest.fn().mockResolvedValue(null),
    find: jest.fn().mockResolvedValue([]),
  };

  let service: HomeService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSiteSettingRepo.findOne.mockResolvedValue(null);
    mockSiteSettingRepo.find.mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        HomeService,
        { provide: getRepositoryToken(FdProduct), useValue: mockFdRepo },
        { provide: DataSource, useValue: mockDataSource },
        { provide: getRepositoryToken(SiteSetting), useValue: mockSiteSettingRepo },
      ],
    }).compile();

    service = moduleRef.get(HomeService);
  });

  it('computes best FD rate and distinct recent updates when optional tables are absent', async () => {
    const newerDate = new Date('2026-12-19T10:00:00.000Z');
    const olderDate = new Date('2026-12-18T10:00:00.000Z');

    mockGetMany.mockResolvedValue([
      {
        id: 'fd-1',
        category: CustomerCategory.SENIOR,
        interestRate: 8.75,
        lastUpdated: newerDate,
        bank: { id: 'b1', name: 'Shriram Finance', isActive: true },
      },
      {
        id: 'fd-2',
        category: CustomerCategory.REGULAR,
        interestRate: 8.25,
        lastUpdated: newerDate,
        bank: { id: 'b1', name: 'Shriram Finance', isActive: true },
      },
      {
        id: 'fd-3',
        category: CustomerCategory.SENIOR,
        interestRate: 8.15,
        lastUpdated: olderDate,
        bank: { id: 'b2', name: 'Bajaj Finance', isActive: true },
      },
    ]);

    mockDataSource.query.mockResolvedValue([{ exists: false }]);

    const result = await service.getHighlights();

    expect(result.bestFdRate).toBe(8.75);
    expect(result.lowestHomeLoanRate).toBeNull();
    expect(result.bestCashbackRate).toBeNull();
    expect(result.latestUpdatedAt).toBe(newerDate.toISOString());
    expect(result.latestVerifiedAt).toBeNull();
    expect(result.recentUpdates).toHaveLength(2);
    expect(result.recentUpdates[0]).toEqual({
      id: 'fd-fd-1',
      bankName: 'Shriram Finance',
      productLine: 'FD rate',
      rate: 8.75,
      changePercent: null,
      updatedAt: newerDate.toISOString(),
    });
  });

  it('returns nulls and empty list when no product rows exist', async () => {
    mockGetMany.mockResolvedValue([]);
    mockDataSource.query.mockResolvedValue([{ exists: false }]);

    const result = await service.getHighlights();

    expect(result).toEqual({
      bestFdRate: null,
      lowestHomeLoanRate: null,
      bestCashbackRate: null,
      latestUpdatedAt: null,
      latestVerifiedAt: null,
      lastVerifiedText: null,
      recentUpdates: [],
    });
  });

  it('merges optional loan and card highlights and caps recent updates at four', async () => {
    const t1 = new Date('2026-12-19T12:00:00.000Z');
    const t2 = new Date('2026-12-19T11:00:00.000Z');
    const t3 = new Date('2026-12-19T10:00:00.000Z');
    const t4 = new Date('2026-12-19T09:00:00.000Z');
    const t5 = new Date('2026-12-19T08:00:00.000Z');

    mockGetMany.mockResolvedValue([
      {
        id: 'fd-1',
        category: CustomerCategory.REGULAR,
        interestRate: 7.75,
        lastUpdated: t4,
        bank: { id: 'b1', name: 'Bajaj Finance', isActive: true },
      },
      {
        id: 'fd-2',
        category: CustomerCategory.REGULAR,
        interestRate: 7.15,
        lastUpdated: t5,
        bank: { id: 'b2', name: 'HDFC Bank', isActive: true },
      },
    ]);

    mockDataSource.query
      .mockResolvedValueOnce([{ exists: true }])
      .mockResolvedValueOnce([
        {
          id: 'loan-1',
          bank_name: 'SBI',
          interest_rate: 8.35,
          last_updated: t2,
        },
        {
          id: 'loan-2',
          bank_name: 'HDFC Bank',
          interest_rate: 8.5,
          last_updated: t3,
        },
      ])
      .mockResolvedValueOnce([{ exists: true }])
      .mockResolvedValueOnce([
        {
          id: 'card-1',
          bank_name: 'Axis Bank',
          max_cashback_rate: 5.0,
          last_updated: t1,
        },
      ]);

    const result = await service.getHighlights();

    expect(result.bestFdRate).toBe(7.75);
    expect(result.lowestHomeLoanRate).toBe(8.35);
    expect(result.bestCashbackRate).toBe(5);
    expect(result.latestUpdatedAt).toBe(t1.toISOString());
    expect(result.latestVerifiedAt).toBeNull();
    expect(result.recentUpdates).toHaveLength(4);
    expect(result.recentUpdates.map((item) => item.id)).toEqual([
      'card-card-1',
      'loan-loan-1',
      'loan-loan-2',
      'fd-fd-1',
    ]);
  });

  it('returns latestVerifiedAt only when a verified timestamp exists on product data', async () => {
    const updatedDate = new Date('2026-12-21T10:00:00.000Z');
    const verifiedDate = new Date('2026-12-20T09:30:00.000Z');

    mockGetMany.mockResolvedValue([
      {
        id: 'fd-1',
        category: CustomerCategory.REGULAR,
        interestRate: 7.25,
        lastUpdated: updatedDate,
        lastVerified: verifiedDate,
        bank: { id: 'b1', name: 'HDFC Bank', isActive: true },
      },
    ]);

    mockDataSource.query.mockResolvedValue([{ exists: false }]);

    const result = await service.getHighlights();
    expect(result.latestVerifiedAt).toBe(verifiedDate.toISOString());
    expect(result.lastVerifiedText).toBeNull();
  });

  it('returns custom lastVerifiedText when configured in site_settings', async () => {
    mockGetMany.mockResolvedValue([]);
    mockDataSource.query.mockResolvedValue([{ exists: false }]);
    mockSiteSettingRepo.find.mockResolvedValue([
      {
        key: 'home_last_verified_text',
        value: 'Verified Dec 2026 by CompareX team',
      },
    ]);

    const result = await service.getHighlights();
    expect(result.lastVerifiedText).toBe('Verified Dec 2026 by CompareX team');

    mockSiteSettingRepo.find.mockResolvedValue([
      {
        key: 'site_visibility_config',
        value: JSON.stringify({
          maintenanceMode: true,
          maintenanceMessage: 'Upgrade in progress',
          tools: {
            FD: { enabled: false, message: 'FD paused' },
          },
        }),
      },
    ]);
    const cfg = await service.getSiteConfig();
    expect(cfg.visibility.maintenanceMode).toBe(true);
    expect(cfg.visibility.tools.FD.enabled).toBe(false);
  });
});
