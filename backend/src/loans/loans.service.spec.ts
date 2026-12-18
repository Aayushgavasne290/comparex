import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { LoanProduct, LoanType } from './loan-product.entity';
import { LoansService } from './loans.service';

describe('LoansService', () => {
  let loansService: LoansService;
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
        LoansService,
        {
          provide: getRepositoryToken(LoanProduct),
          useValue: {
            createQueryBuilder: jest.fn(() => queryBuilderMock),
          },
        },
      ],
    }).compile();

    loansService = module.get<LoansService>(LoansService);
    jest.clearAllMocks();
  });

  it('ranks by lowest total cost and emits lowestEmiNote when lowest EMI differs', async () => {
    const now = new Date('2026-12-18T00:00:00.000Z');
    getManyMock.mockResolvedValue([
      {
        id: 'loan-low-emi',
        bank: { id: 'b1', name: 'Low EMI Bank', officialUrl: 'https://a.example', isActive: true },
        loanType: LoanType.HOME,
        minAmount: 100000,
        maxAmount: 50000000,
        minTenureMonths: 12,
        maxTenureMonths: 360,
        interestRate: 8.4,
        processingFeePercent: 1.5,
        isActive: true,
        lastUpdated: now,
        lastVerified: now,
      },
      {
        id: 'loan-low-cost',
        bank: { id: 'b2', name: 'Low Cost Bank', officialUrl: 'https://b.example', isActive: true },
        loanType: LoanType.HOME,
        minAmount: 100000,
        maxAmount: 50000000,
        minTenureMonths: 12,
        maxTenureMonths: 360,
        interestRate: 8.6,
        processingFeePercent: 0,
        isActive: true,
        lastUpdated: now,
        lastVerified: now,
      },
    ]);

    const response = await loansService.compare({
      amount: 1000000,
      tenureMonths: 12,
      loanType: LoanType.HOME,
    });

    expect(response.optimizationMetric).toContain('Lowest Total Cost');
    expect(response.results).toHaveLength(2);
    expect(response.results[0].bankName).toBe('Low Cost Bank');
    expect(response.results[0].totalCost).toBeLessThan(
      response.results[1].totalCost,
    );
    expect(response.lowestEmiNote).toContain('Low EMI Bank offers a lower monthly EMI');
  });

  it('returns empty results when no loans match criteria', async () => {
    getManyMock.mockResolvedValue([]);

    const response = await loansService.compare({
      amount: 10000,
      tenureMonths: 6,
      loanType: LoanType.CAR,
    });

    expect(response.results).toEqual([]);
    expect(response.lowestEmiNote).toBeNull();
  });
});
