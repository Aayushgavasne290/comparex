import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BestTwoCardComboResult,
  calculateCardBenefits,
  calculateFeeBreakEvenMonthlySpend,
  CardRewardRates,
  ComboCardSummaryInput,
  findBestTwoCardCombo,
} from './card-calculator';
import { CreditCard } from './credit-card.entity';
import { CompareCardsDto } from './dto/compare-cards.dto';

export interface CardMatchItem {
  id: string;
  bankId: string;
  bankName: string;
  bankLogoPath: string | null;
  cardImageUrl: string | null;
  cardName: string;
  tierLabel: string;
  cardTheme: string;
  bestRewardLabel: string;
  rewardRateDisplay: string;
  maxCashbackRate: number;
  annualFee: number;
  estimatedAnnualRewards: number;
  netBenefit: number;
  feeBreakEvenMonthlySpend: number | null;
  monthlyRewardCap: number | null;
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
  bestTwoCardCombo: BestTwoCardComboResult | null;
}

@Injectable()
export class CardsService {
  constructor(
    @InjectRepository(CreditCard)
    private readonly cardRepo: Repository<CreditCard>,
  ) {}

  async compareCards(query: CompareCardsDto): Promise<CompareCardsResponse> {
    const now = new Date();
    const rows = await this.cardRepo
      .createQueryBuilder('card')
      .innerJoinAndSelect('card.bank', 'bank')
      .where('card.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .andWhere('(card.expiresAt IS NULL OR card.expiresAt > :now)', { now })
      .getMany();

    const spend = {
      food: query.food,
      fuel: query.fuel,
      shopping: query.shopping,
      travel: query.travel,
      other: query.other,
    };

    const monthlySpend =
      spend.food + spend.fuel + spend.shopping + spend.travel + spend.other;

    const comboInputs: ComboCardSummaryInput[] = [];

    const cards: CardMatchItem[] = rows.map((row) => {
      const rates: CardRewardRates = {
        foodRate: row.foodRate,
        fuelRate: row.fuelRate,
        shoppingRate: row.shoppingRate,
        travelRate: row.travelRate,
        otherRate: row.otherRate,
        annualFee: row.annualFee,
        monthlyRewardCap: row.monthlyRewardCap ?? null,
        foodRewardCap: row.foodRewardCap ?? null,
        fuelRewardCap: row.fuelRewardCap ?? null,
        shoppingRewardCap: row.shoppingRewardCap ?? null,
        travelRewardCap: row.travelRewardCap ?? null,
        otherRewardCap: row.otherRewardCap ?? null,
      };

      const calc = calculateCardBenefits(spend, rates);
      const feeBreakEvenMonthlySpend = calculateFeeBreakEvenMonthlySpend(
        spend,
        rates,
      );

      const cibilEligible =
        query.cibilScore !== undefined
          ? query.cibilScore >= row.minCibilScore
          : true;

      comboInputs.push({
        id: row.id,
        bankId: row.bank.id,
        bankName: row.bank.name,
        cardName: row.cardName,
        minCibilScore: row.minCibilScore,
        cibilEligible,
        rates,
      });

      return {
        id: row.id,
        bankId: row.bank.id,
        bankName: row.bank.name,
        bankLogoPath: row.bank.logoPath ?? null,
        cardImageUrl: row.cardImageUrl ?? null,
        cardName: row.cardName,
        tierLabel: row.tierLabel,
        cardTheme: row.cardTheme,
        bestRewardLabel: row.bestRewardLabel,
        rewardRateDisplay: row.rewardRateDisplay,
        maxCashbackRate: row.maxCashbackRate,
        annualFee: calc.annualFee,
        estimatedAnnualRewards: calc.estimatedAnnualRewards,
        netBenefit: calc.netBenefit,
        feeBreakEvenMonthlySpend,
        monthlyRewardCap: row.monthlyRewardCap ?? null,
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

    const bestSingleCardNetBenefit =
      cards.length > 0 ? cards[0].netBenefit : Number.NEGATIVE_INFINITY;
    const bestTwoCardCombo = findBestTwoCardCombo(
      spend,
      comboInputs,
      bestSingleCardNetBenefit,
    );

    return {
      monthlySpend,
      annualSpend: monthlySpend * 12,
      cibilScore: query.cibilScore ?? null,
      count: cards.length,
      cards,
      bestTwoCardCombo,
    };
  }
}
