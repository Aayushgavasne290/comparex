import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CardsService } from './cards.service';
import { CreditCard } from './credit-card.entity';

describe('CardsService', () => {
  const mockGetMany = jest.fn();
  const mockQueryBuilder = {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: mockGetMany,
  };

  const mockCardRepo = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
  };

  let service: CardsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CardsService,
        { provide: getRepositoryToken(CreditCard), useValue: mockCardRepo },
      ],
    }).compile();

    service = moduleRef.get(CardsService);
  });

  it('ranks matched credit cards by highest net benefit and checks CIBIL fit', async () => {
    const now = new Date('2026-12-20T10:00:00.000Z');
    mockGetMany.mockResolvedValue([
      {
        id: 'c-atlas',
        cardName: 'Axis Atlas',
        tierLabel: 'SIGNATURE',
        cardTheme: 'royal',
        bestRewardLabel: 'Travel',
        rewardRateDisplay: 'Up to 5.0%',
        maxCashbackRate: 5,
        annualFee: 5000,
        foodRate: 1.5,
        fuelRate: 0,
        shoppingRate: 1.5,
        travelRate: 5,
        otherRate: 1,
        minCibilScore: 760,
        officialUrl: null,
        lastUpdated: now,
        bank: { id: 'b-axis', name: 'Axis Bank', officialUrl: 'https://axisbank.com' },
      },
      {
        id: 'c-millennia',
        cardName: 'HDFC Millennia',
        tierLabel: 'SIGNATURE',
        cardTheme: 'navy',
        bestRewardLabel: 'Shopping',
        rewardRateDisplay: 'Up to 5.0%',
        maxCashbackRate: 5,
        annualFee: 1000,
        foodRate: 1.5,
        fuelRate: 0,
        shoppingRate: 5,
        travelRate: 1,
        otherRate: 0.5,
        minCibilScore: 720,
        officialUrl: null,
        lastUpdated: now,
        bank: { id: 'b-hdfc', name: 'HDFC Bank', officialUrl: 'https://hdfcbank.com' },
      },
    ]);

    const result = await service.compareCards({
      food: 12000,
      fuel: 6000,
      shopping: 15000,
      travel: 8000,
      other: 9000,
      cibilScore: 740,
    });

    expect(result.count).toBe(2);
    expect(result.cards[0].cardName).toBe('HDFC Millennia');
    expect(result.cards[0].netBenefit).toBe(11660);
    expect(result.cards[0].cibilEligible).toBe(true);
    expect(result.cards[1].cardName).toBe('Axis Atlas');
    expect(result.cards[1].cibilEligible).toBe(false);
  });
});
