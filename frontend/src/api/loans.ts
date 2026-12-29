import api from './axios';

export type LoanType = 'HOME' | 'CAR' | 'PERSONAL';

export interface LoanOfferItem {
  id: string;
  bankId: string;
  bankName: string;
  bankLogoPath?: string | null;
  officialUrl: string | null;
  loanType: LoanType;
  interestRate: number;
  processingFee: number;
  processingFeePercent: number;
  minCibilScore: number;
  cibilEligible: boolean;
  emi: number;
  totalInterest: number;
  totalPayment: number;
  totalCost: number;
  lastUpdated: string;
}

export interface CompareLoansResponse {
  loanType: LoanType;
  amount: number;
  tenureMonths: number;
  cibilScore: number | null;
  count: number;
  offers: LoanOfferItem[];
}

export async function compareLoans(params: {
  loanType: LoanType;
  amount: number;
  tenureMonths: number;
  cibilScore?: number;
}): Promise<CompareLoansResponse> {
  const response = await api.get<CompareLoansResponse>('/loans/compare', {
    params,
  });
  return response.data;
}
