import api from './axios';

export interface CardMatchItem {
  id: string;
  bankId: string;
  bankName: string;
  bankLogoPath?: string | null;
  cardImageUrl?: string | null;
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
  monthlyRewardCap?: number | null;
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

export interface ComboCardMember {
  id: string;
  bankId: string;
  bankName: string;
  cardName: string;
  annualFee: number;
  minCibilScore: number;
  cibilEligible: boolean;
  monthlyRewardCap: number | null;
}

export interface ComboCategoryAssignment {
  category: 'food' | 'fuel' | 'shopping' | 'travel' | 'other';
  label: string;
  monthlySpend: number;
  assignedCardId: string;
  assignedCardName: string;
  assignedBankName: string;
  rewardRate: number;
  annualReward: number;
}

export interface BestTwoCardCombo {
  cardA: ComboCardMember;
  cardB: ComboCardMember;
  estimatedAnnualRewards: number;
  combinedAnnualFee: number;
  netBenefit: number;
  extraBenefitOverBestSingle: number;
  cibilEligible: boolean;
  categoryAssignments: ComboCategoryAssignment[];
}

export interface CompareCardsResponse {
  monthlySpend: number;
  annualSpend: number;
  cibilScore: number | null;
  count: number;
  cards: CardMatchItem[];
  bestTwoCardCombo?: BestTwoCardCombo | null;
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
