import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BankInstitutionType } from '../banks/bank.entity';
import { CustomerCategory, FdProduct } from './fd-product.entity';
import { FdService } from './fd.service';

describe('FdService', () => {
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
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
  };

  let service: FdService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        FdService,
        { provide: getRepositoryToken(FdProduct), useValue: mockFdRepo },
      ],
    }).compile();

    service = moduleRef.get(FdService);
  });

  it('groups active non-expired REGULAR and SENIOR FD slabs by bank', async () => {
    const now = new Date('2026-12-26T10:00:00.000Z');
    mockFdRepo.count.mockResolvedValue(2);
    mockGetMany.mockResolvedValue([
      {
        id: 'fd-reg',
        category: CustomerCategory.REGULAR,
        minTenureMonths: 12,
        maxTenureMonths: 23,
        slabLabel: '12–23 months',
        interestRate: 7.25,
        compoundingPerYear: 4,
        lastUpdated: now,
        bank: {
          id: 'bank-shriram',
          name: 'Shriram Finance',
          shortName: 'Shriram Finance',
          institutionType: BankInstitutionType.NBFC,
          ratingLabel: 'ICRA AA+',
          logoPath: '/logos/shriram.svg',
          officialUrl: 'https://www.shriramfinance.in/fixed-deposit',
        },
      },
      {
        id: 'fd-sen',
        category: CustomerCategory.SENIOR,
        minTenureMonths: 12,
        maxTenureMonths: 23,
        slabLabel: '12–23 months',
        interestRate: 7.75,
        compoundingPerYear: 4,
        lastUpdated: now,
        bank: {
          id: 'bank-shriram',
          name: 'Shriram Finance',
          shortName: 'Shriram Finance',
          institutionType: BankInstitutionType.NBFC,
          ratingLabel: 'ICRA AA+',
          logoPath: '/logos/shriram.svg',
          officialUrl: 'https://www.shriramfinance.in/fixed-deposit',
        },
      },
    ]);

    const result = await service.getActiveInstitutions(now);

    expect(result.totalStoredProducts).toBe(2);
    expect(result.institutions).toHaveLength(1);
    expect(result.institutions[0].type).toBe(BankInstitutionType.NBFC);
    expect(result.institutions[0].slabs[0]).toEqual({
      minMonths: 12,
      maxMonths: 23,
      label: '12–23 months',
      regularRate: 7.25,
      seniorRate: 7.75,
    });
  });
});
