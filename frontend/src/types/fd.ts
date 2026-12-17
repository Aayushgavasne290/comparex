export type CustomerCategory = 'REGULAR' | 'SENIOR';

export interface FdCompareQuery {
  amount: number;
  tenureMonths: number;
  category: CustomerCategory;
}

export interface FdCompareItem {
  rank: number;
  productId: string;
  bankName: string;
  officialUrl: string | null;
  category: CustomerCategory;
  interestRate: number;
  compoundingPerYear: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  principal: number;
  tenureMonths: number;
  maturityAmount: number;
  interestEarned: number;
  explanation: string;
  lastUpdated: string;
  lastVerified: string | null;
}

export interface FdCompareResponse {
  optimizationMetric: string;
  isSampleData: boolean;
  disclaimer: string;
  query: FdCompareQuery;
  results: FdCompareItem[];
}
