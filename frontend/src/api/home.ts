import api from './axios';

export interface HomeRateUpdateItem {
  id: string;
  bankName: string;
  productLine: string;
  rate: number | null;
  changePercent: number | null;
  updatedAt: string;
}

export interface HomeHighlights {
  bestFdRate: number | null;
  lowestHomeLoanRate: number | null;
  bestCashbackRate: number | null;
  latestUpdatedAt: string | null;
  latestVerifiedAt?: string | null;
  lastVerifiedText?: string | null;
  recentUpdates: HomeRateUpdateItem[];
}

export async function fetchHomeHighlights(): Promise<HomeHighlights> {
  const response = await api.get<HomeHighlights>('/home/highlights');
  return response.data;
}
