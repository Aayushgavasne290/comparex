import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CustomerCategory, FdProduct } from './fd-product.entity';
import { FdService } from './fd.service';

describe('FdService', () => {
  let fdService: FdService;
  const getManyMock = jest.fn();

  beforeEach(async () => {
    const queryBuilderMock = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: getManyMock,
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FdService,
        {
          provide: getRepositoryToken(FdProduct),
          useValue: {
            createQueryBuilder: jest.fn(() => queryBuilderMock),
          },
        },
      ],
    }).compile();

    fdService = module.get<FdService>(FdService);
    jest.clearAllMocks();
  });

  it('ranks matching FD products by highest maturity with explanations', async () => {
    const now = new Date('2026-12-17T00:00:00.000Z');
    getManyMock.mockResolvedValue([
      {
        id: 'fd-1',
        bank: { id: 'b1', name: 'Bank A (Sample)', officialUrl: 'https://a.example', isActive: true },
        category: CustomerCategory.REGULAR,
        minTenureMonths: 12,
        maxTenureMonths: 36,
        interestRate: 6.8,
        compoundingPerYear: 4,
        isActive: true,
        lastUpdated: now,
        lastVerified: now,
      },
      {
        id: 'fd-2',
        bank: { id: 'b2', name: 'Bank B (Sample)', officialUrl: 'https://b.example', isActive: true },
        category: CustomerCategory.REGULAR,
        minTenureMonths: 12,
        maxTenureMonths: 36,
        interestRate: 7.2,
        compoundingPerYear: 4,
        isActive: true,
        lastUpdated: now,
        lastVerified: now,
      },
    ]);

    const response = await fdService.compare({
      amount: 100000,
      tenureMonths: 12,
      category: CustomerCategory.REGULAR,
    });

    expect(response.optimizationMetric).toBe('Highest Maturity Amount (INR)');
    expect(response.results).toHaveLength(2);
    expect(response.results[0].rank).toBe(1);
    expect(response.results[0].bankName).toBe('Bank B (Sample)');
    expect(response.results[0].maturityAmount).toBeGreaterThan(
      response.results[1].maturityAmount,
    );
    expect(response.results[0].explanation).toContain('Highest maturity');
    expect(response.results[1].rank).toBe(2);
    expect(response.results[1].explanation).toContain('Ranks #2');
  });

  it('returns empty results when no active slabs match', async () => {
    getManyMock.mockResolvedValue([]);

    const response = await fdService.compare({
      amount: 50000,
      tenureMonths: 2,
      category: CustomerCategory.SENIOR,
    });

    expect(response.results).toEqual([]);
  });
});
