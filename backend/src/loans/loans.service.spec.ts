import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { LoanProduct, LoanType } from './loan-product.entity';
import { LoansService } from './loans.service';

describe('LoansService', () => {
  const mockGetMany = jest.fn();
  const mockQueryBuilder = {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: mockGetMany,
  };

  const mockLoanRepo = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
  };

  let service: LoansService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        LoansService,
        { provide: getRepositoryToken(LoanProduct), useValue: mockLoanRepo },
      ],
    }).compile();

    service = moduleRef.get(LoansService);
  });

  it('ranks loan offers by lowest total borrowing cost and flags CIBIL eligibility', async () => {
    const now = new Date('2026-12-19T10:00:00.000Z');
    mockGetMany.mockResolvedValue([
      {
        id: 'l-hdfc',
        loanType: LoanType.HOME,
        interestRate: 8.5,
        processingFeePercent: 0,
        processingFeeFixed: 15000,
        minCibilScore: 760,
        lastUpdated: now,
        bank: { id: 'b-hdfc', name: 'HDFC Bank', officialUrl: 'https://hdfcbank.com' },
      },
      {
        id: 'l-bajaj',
        loanType: LoanType.HOME,
        interestRate: 8.15,
        processingFeePercent: 0,
        processingFeeFixed: 12000,
        minCibilScore: 720,
        lastUpdated: now,
        bank: { id: 'b-bajaj', name: 'Bajaj Finance', officialUrl: 'https://bajajfinserv.in' },
      },
    ]);

    const result = await service.compareLoans({
      loanType: LoanType.HOME,
      amount: 3000000,
      tenureMonths: 180,
      cibilScore: 740,
    });

    expect(result.count).toBe(2);
    expect(result.offers[0].bankName).toBe('Bajaj Finance');
    expect(result.offers[0].cibilEligible).toBe(true);
    expect(result.offers[1].bankName).toBe('HDFC Bank');
    expect(result.offers[1].cibilEligible).toBe(false);
    expect(result.offers[0].totalCost).toBeLessThan(result.offers[1].totalCost);
  });
});
