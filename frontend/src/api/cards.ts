import api from './axios';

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

export async function compareCards(params: {
  food: number;
  fuel: number;
  shopping: number;
  travel: number;
  other: number;
  cibilScore?: number;
}): Promise<CompareCardsResponse> {
  const response = await api.get<CompareCardsResponse>('/cards/compare', {
    params,
  });
  return response.data;
}
