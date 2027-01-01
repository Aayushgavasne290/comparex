export type GoldLoanSchemeType = 'EMI' | 'BULLET' | 'OVERDRAFT';
export type GoldPurity = '22K' | '24K';

export interface GoldLoanOfferInput {
  id: string;
  bankName: string;
  shortName: string;
  logoPath: string;
  schemeType: GoldLoanSchemeType;
  schemeLabel: string;
  interestRate: number;
  processingFeePercent: number;
  maxLtvPercent: number;
  minAmount: number;
  maxAmount: number;
  cibilNote: string;
  officialUrl: string;
}

export interface CalculatedGoldLoanOffer extends GoldLoanOfferInput {
  rank: number;
  monthlyOutflow: number;
  totalInterest: number;
  processingFee: number;
  totalCost: number;
}

export const GOLD_RATE_PER_GRAM_INR: Record<GoldPurity, number> = {
  '22K': 7120,
  '24K': 7760,
};

export const RBI_MAX_GOLD_LTV_PERCENT = 75;

export const GOLD_LOAN_OFFERS: readonly GoldLoanOfferInput[] = [
  {
    id: 'sbi-gold-emi',
    bankName: 'State Bank of India',
    shortName: 'SBI',
    logoPath: '/logos/sbi.svg',
    schemeType: 'EMI',
    schemeLabel: 'SBI Gold Loan (EMI)',
    interestRate: 8.85,
    processingFeePercent: 0.25,
    maxLtvPercent: 75,
    minAmount: 20000,
    maxAmount: 5000000,
    cibilNote: 'Secured by gold · Flexible for 600+ / NTC',
    officialUrl: 'https://sbi.co.in/web/personal-banking/loans/gold-loan',
  },
  {
    id: 'sbi-gold-bullet',
    bankName: 'State Bank of India',
    shortName: 'SBI Bullet',
    logoPath: '/logos/sbi.svg',
    schemeType: 'BULLET',
    schemeLabel: 'SBI Liquid / Bullet Repayment',
    interestRate: 9.1,
    processingFeePercent: 0.25,
    maxLtvPercent: 75,
    minAmount: 20000,
    maxAmount: 5000000,
    cibilNote: 'Pay principal + interest at maturity',
    officialUrl: 'https://sbi.co.in/web/personal-banking/loans/gold-loan',
  },
  {
    id: 'bob-gold-emi',
    bankName: 'Bank of Baroda',
    shortName: 'Bank of Baroda',
    logoPath: '/logos/bob.svg',
    schemeType: 'EMI',
    schemeLabel: 'Baroda Gold Loan (EMI)',
    interestRate: 9.15,
    processingFeePercent: 0.2,
    maxLtvPercent: 75,
    minAmount: 25000,
    maxAmount: 5000000,
    cibilNote: 'Low processing fee · Gold collateral',
    officialUrl: 'https://www.bankofbaroda.in/personal-banking/loans/gold-loan',
  },
  {
    id: 'canara-gold-od',
    bankName: 'Canara Bank',
    shortName: 'Canara Bank',
    logoPath: '/logos/canara.svg',
    schemeType: 'OVERDRAFT',
    schemeLabel: 'Swarna Overdraft Against Gold',
    interestRate: 9.25,
    processingFeePercent: 0.5,
    maxLtvPercent: 75,
    minAmount: 25000,
    maxAmount: 3500000,
    cibilNote: 'Pay interest only on utilized amount',
    officialUrl: 'https://canarabank.com/',
  },
  {
    id: 'hdfc-gold-emi',
    bankName: 'HDFC Bank',
    shortName: 'HDFC Bank',
    logoPath: '/logos/hdfc.svg',
    schemeType: 'EMI',
    schemeLabel: 'HDFC Sampoorna Bharosa (EMI)',
    interestRate: 9.5,
    processingFeePercent: 1.0,
    maxLtvPercent: 75,
    minAmount: 25000,
    maxAmount: 5000000,
    cibilNote: 'Helps rebuild CIBIL with monthly EMIs',
    officialUrl: 'https://www.hdfcbank.com/personal/borrow/popular-loans/gold-loan',
  },
  {
    id: 'hdfc-gold-od',
    bankName: 'HDFC Bank',
    shortName: 'HDFC Overdraft',
    logoPath: '/logos/hdfc.svg',
    schemeType: 'OVERDRAFT',
    schemeLabel: 'HDFC Gold Overdraft Flexi',
    interestRate: 10.25,
    processingFeePercent: 1.0,
    maxLtvPercent: 75,
    minAmount: 25000,
    maxAmount: 5000000,
    cibilNote: 'Withdraw & repay anytime within limit',
    officialUrl: 'https://www.hdfcbank.com/personal/borrow/popular-loans/gold-loan',
  },
  {
    id: 'icici-gold-emi',
    bankName: 'ICICI Bank',
    shortName: 'ICICI Bank',
    logoPath: '/logos/icici.svg',
    schemeType: 'EMI',
    schemeLabel: 'ICICI Instant Gold Loan',
    interestRate: 9.85,
    processingFeePercent: 1.0,
    maxLtvPercent: 75,
    minAmount: 20000,
    maxAmount: 5000000,
    cibilNote: 'Quick sanction · Regular EMI builds credit',
    officialUrl: 'https://www.icicibank.com/personal-banking/loans/gold-loan',
  },
  {
    id: 'axis-gold-bullet',
    bankName: 'Axis Bank',
    shortName: 'Axis Bank',
    logoPath: '/logos/axis.svg',
    schemeType: 'BULLET',
    schemeLabel: 'Axis Power Gold Bullet',
    interestRate: 10.5,
    processingFeePercent: 0.75,
    maxLtvPercent: 75,
    minAmount: 25000,
    maxAmount: 4000000,
    cibilNote: 'Zero pre-closure charges on standard tiers',
    officialUrl: 'https://www.axisbank.com/retail/loans/gold-loan',
  },
  {
    id: 'federal-gold-emi',
    bankName: 'Federal Bank',
    shortName: 'Federal Bank',
    logoPath: '/logos/federal.svg',
    schemeType: 'EMI',
    schemeLabel: 'DigiGold Value Loan (EMI)',
    interestRate: 10.75,
    processingFeePercent: 0.5,
    maxLtvPercent: 75,
    minAmount: 10000,
    maxAmount: 5000000,
    cibilNote: 'Friendly for low-CIBIL & rural/urban users',
    officialUrl: 'https://www.federalbank.co.in/gold-loan',
  },
  {
    id: 'muthoot-gold',
    bankName: 'Muthoot Finance',
    shortName: 'Muthoot Finance',
    logoPath: '',
    schemeType: 'BULLET',
    schemeLabel: 'Muthoot One Percent / Power Gold',
    interestRate: 11.9,
    processingFeePercent: 0.25,
    maxLtvPercent: 75,
    minAmount: 5000,
    maxAmount: 5000000,
    cibilNote: 'Minimal income/CIBIL docs · 75% LTV',
    officialUrl: 'https://www.muthootfinance.com/gold-loan',
  },
] as const;

export interface GoldSchemeSummary {
  schemeType: GoldLoanSchemeType;
  label: string;
  bestOffer: CalculatedGoldLoanOffer;
  extraCostVsCheapest: number;
}

export function calculateMaxEligibleGoldLoan(
  grams: number,
  purity: GoldPurity,
): { marketValue: number; maxLoan: number } {
  if (!Number.isFinite(grams) || grams <= 0) {
    return { marketValue: 0, maxLoan: 0 };
  }
  const marketValue = Math.round(grams * GOLD_RATE_PER_GRAM_INR[purity]);
  const maxLoan = Math.round((marketValue * RBI_MAX_GOLD_LTV_PERCENT) / 100);
  return { marketValue, maxLoan };
}

export function calculateRequiredGoldGrams(
  targetLoan: number,
  purity: GoldPurity,
): number {
  if (!Number.isFinite(targetLoan) || targetLoan <= 0) {
    return 0;
  }
  const maxLoanPerGram =
    (GOLD_RATE_PER_GRAM_INR[purity] * RBI_MAX_GOLD_LTV_PERCENT) / 100;
  return Math.ceil((targetLoan / maxLoanPerGram) * 10) / 10;
}

export function calculateGoldLoanOffers(params: {
  principal: number;
  tenureMonths: number;
  schemeFilter: GoldLoanSchemeType | 'ALL';
}): CalculatedGoldLoanOffer[] {
  const { principal, tenureMonths, schemeFilter } = params;
  if (principal <= 0 || tenureMonths <= 0) {
    return [];
  }

  const filtered = GOLD_LOAN_OFFERS.filter((item) => {
    if (principal < item.minAmount || principal > item.maxAmount) {
      return false;
    }
    return schemeFilter === 'ALL' || item.schemeType === schemeFilter;
  });

  const computed = filtered.map((item) => {
    const monthlyRate = item.interestRate / (12 * 100);
    const processingFee = Math.round(
      (principal * item.processingFeePercent) / 100,
    );

    let monthlyOutflow = 0;
    let totalInterest = 0;

    if (item.schemeType === 'EMI') {
      if (monthlyRate === 0) {
        monthlyOutflow = Math.round(principal / tenureMonths);
      } else {
        const factor = Math.pow(1 + monthlyRate, tenureMonths);
        monthlyOutflow = Math.round(
          (principal * monthlyRate * factor) / (factor - 1),
        );
      }
      totalInterest = Math.max(0, monthlyOutflow * tenureMonths - principal);
    } else if (item.schemeType === 'OVERDRAFT') {
      // Interest-only monthly servicing assuming 100% limit utilization
      monthlyOutflow = Math.round(principal * monthlyRate);
      totalInterest = Math.round(monthlyOutflow * tenureMonths);
    } else {
      // Bullet repayment: simple interest accrued cleanly across tenure
      totalInterest = Math.round(
        (principal * item.interestRate * (tenureMonths / 12)) / 100,
      );
      monthlyOutflow = Math.round((principal + totalInterest) / tenureMonths);
    }

    const totalCost = principal + totalInterest + processingFee;

    return {
      ...item,
      rank: 0,
      monthlyOutflow,
      totalInterest,
      processingFee,
      totalCost,
    };
  });

  computed.sort(
    (a, b) => a.totalCost - b.totalCost || a.interestRate - b.interestRate,
  );

  return computed.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

const SCHEME_DISPLAY_LABELS: Record<GoldLoanSchemeType, string> = {
  EMI: 'Monthly EMI',
  BULLET: 'Bullet Maturity',
  OVERDRAFT: 'Overdraft Flexi',
};

export function summarizeGoldSchemesByType(
  principal: number,
  tenureMonths: number,
): GoldSchemeSummary[] {
  const allOffers = calculateGoldLoanOffers({
    principal,
    tenureMonths,
    schemeFilter: 'ALL',
  });
  if (allOffers.length === 0) {
    return [];
  }

  const lowestCost = allOffers[0].totalCost;
  const order: readonly GoldLoanSchemeType[] = ['EMI', 'BULLET', 'OVERDRAFT'];

  return order
    .map((schemeType) => {
      const bestOffer = allOffers.find(
        (offer) => offer.schemeType === schemeType,
      );
      if (!bestOffer) return null;
      return {
        schemeType,
        label: SCHEME_DISPLAY_LABELS[schemeType],
        bestOffer,
        extraCostVsCheapest: Math.max(0, bestOffer.totalCost - lowestCost),
      };
    })
    .filter((item): item is GoldSchemeSummary => Boolean(item));
}
