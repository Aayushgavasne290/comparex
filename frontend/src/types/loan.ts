export type LoanType = 'HOME' | 'PERSONAL' | 'EDUCATION' | 'CAR';

export interface LoanCompareQuery {
  amount: number;
  tenureMonths: number;
  loanType: LoanType;
}

export interface LoanCompareItem {
  rank: number;
  productId: string;
  bankName: string;
  officialUrl: string | null;
  loanType: LoanType;
  interestRate: number;
  processingFeePercent: number;
  principal: number;
  tenureMonths: number;
  emi: number;
  totalInterest: number;
  processingFee: number;
  totalPayment: number;
  totalCost: number;
  explanation: string;
  lastUpdated: string;
  lastVerified: string | null;
}

export interface LoanCompareResponse {
  optimizationMetric: string;
  lowestEmiNote: string | null;
  isSampleData: boolean;
  disclaimer: string;
  query: LoanCompareQuery;
  results: LoanCompareItem[];
}
