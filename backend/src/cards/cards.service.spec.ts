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
    expect(result.cards[0].feeBreakEvenMonthlySpend).toBe(3950);
    expect(result.cards[0].cibilEligible).toBe(true);
    expect(result.cards[1].cardName).toBe('Axis Atlas');
    expect(result.cards[1].cibilEligible).toBe(false);
    // Axis Atlas wins travel (4800 vs 960 = +3840) but adds 5000 fee -> does NOT beat single card
    expect(result.bestTwoCardCombo).toBeNull();
  });

  it('returns bestTwoCardCombo when pairing two cards beats the best single card', async () => {
    const now = new Date('2026-12-20T10:00:00.000Z');
    mockGetMany.mockResolvedValue([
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
      {
        id: 'c-indianoil',
        cardName: 'IndianOil Axis Card',
        tierLabel: 'REWARDS',
        cardTheme: 'gold',
        bestRewardLabel: 'Fuel',
        rewardRateDisplay: 'Up to 4.0%',
        maxCashbackRate: 4,
        annualFee: 500,
        foodRate: 1,
        fuelRate: 4,
        shoppingRate: 1.5,
        travelRate: 0.5,
        otherRate: 0.5,
        minCibilScore: 690,
        officialUrl: null,
        lastUpdated: now,
        bank: { id: 'b-axis', name: 'Axis Bank', officialUrl: 'https://axisbank.com' },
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

    expect(result.bestTwoCardCombo).not.toBeNull();
    expect(result.bestTwoCardCombo?.estimatedAnnualRewards).toBe(15540);
    expect(result.bestTwoCardCombo?.combinedAnnualFee).toBe(1500);
    expect(result.bestTwoCardCombo?.netBenefit).toBe(14040);
    expect(result.bestTwoCardCombo?.extraBenefitOverBestSingle).toBe(2380);
  });
});
