import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';
import { HomeService } from './home.service';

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

  let service: HomeService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        HomeService,
        { provide: getRepositoryToken(FdProduct), useValue: mockFdRepo },
        { provide: DataSource, useValue: mockDataSource },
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
      recentUpdates: [],
    });
  });
});
