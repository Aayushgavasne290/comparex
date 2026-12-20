import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { calculateCardBenefits } from './card-calculator';
import { CreditCard } from './credit-card.entity';
import { CompareCardsDto } from './dto/compare-cards.dto';

export interface CardMatchItem {
  id: string;
  bankId: string;
  bankName: string;
  cardName: string;
  tierLabel: string;
  cardTheme: string;
  bestRewardLabel: string;
  rewardRateDisplay: string;
  maxCashbackRate: number;
  annualFee: number;
  estimatedAnnualRewards: number;
  netBenefit: number;
  minCibilScore: number;
  cibilEligible: boolean;
  officialUrl: string | null;
  categoryBreakdown: {
    food: number;
    fuel: number;
    shopping: number;
    travel: number;
    other: number;
  };
  lastUpdated: string;
}

export interface CompareCardsResponse {
  monthlySpend: number;
  annualSpend: number;
  cibilScore: number | null;
  count: number;
  cards: CardMatchItem[];
}

@Injectable()
export class CardsService {
  constructor(
    @InjectRepository(CreditCard)
    private readonly cardRepo: Repository<CreditCard>,
  ) {}

  async compareCards(query: CompareCardsDto): Promise<CompareCardsResponse> {
    const rows = await this.cardRepo
      .createQueryBuilder('card')
      .innerJoinAndSelect('card.bank', 'bank')
      .where('card.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .getMany();

    const monthlySpend =
      query.food + query.fuel + query.shopping + query.travel + query.other;

    const cards: CardMatchItem[] = rows.map((row) => {
      const calc = calculateCardBenefits(
        {
          food: query.food,
          fuel: query.fuel,
          shopping: query.shopping,
          travel: query.travel,
          other: query.other,
        },
        {
          foodRate: row.foodRate,
          fuelRate: row.fuelRate,
          shoppingRate: row.shoppingRate,
          travelRate: row.travelRate,
          otherRate: row.otherRate,
          annualFee: row.annualFee,
        },
      );

      const cibilEligible =
        query.cibilScore !== undefined
          ? query.cibilScore >= row.minCibilScore
          : true;

      return {
        id: row.id,
        bankId: row.bank.id,
        bankName: row.bank.name,
        cardName: row.cardName,
        tierLabel: row.tierLabel,
        cardTheme: row.cardTheme,
        bestRewardLabel: row.bestRewardLabel,
        rewardRateDisplay: row.rewardRateDisplay,
        maxCashbackRate: row.maxCashbackRate,
        annualFee: calc.annualFee,
        estimatedAnnualRewards: calc.estimatedAnnualRewards,
        netBenefit: calc.netBenefit,
        minCibilScore: row.minCibilScore,
        cibilEligible,
        officialUrl: row.officialUrl ?? row.bank.officialUrl,
        categoryBreakdown: calc.categoryBreakdown,
        lastUpdated: row.lastUpdated.toISOString(),
      };
    });

    cards.sort((a, b) => {
      if (b.netBenefit !== a.netBenefit) {
        return b.netBenefit - a.netBenefit;
      }
      return b.estimatedAnnualRewards - a.estimatedAnnualRewards;
    });

    return {
      monthlySpend,
      annualSpend: monthlySpend * 12,
      cibilScore: query.cibilScore ?? null,
      count: cards.length,
      cards,
    };
  }
}
