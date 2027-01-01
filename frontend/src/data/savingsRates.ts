import { CustomerCategory, InstitutionType } from './fdRates';

export interface BankSavingsAccount {
  id: string;
  name: string;
  shortName: string;
  type: Exclude<InstitutionType, 'NBFC'>;
  logoPath: string;
  officialUrl: string;
  savingsRate: number;
  seniorSavingsBonus: number;
  rateSlabNote: string;
  minBalanceLabel: string;
  zeroBalanceAvailable: boolean;
  autoSweepAvailable: boolean;
}

export interface CalculatedSavingsOffer {
  bank: BankSavingsAccount;
  rank: number;
  effectiveRate: number;
  principal: number;
  endingBalance: number;
  interestEarned: number;
  postTaxBalance: number;
  postTaxInterest: number;
  fdExtraGain: number | null;
}

export const SECTION_80TTA_LIMIT = 10000;
export const SECTION_80TTB_LIMIT = 50000;

export const BANK_SAVINGS_ACCOUNTS: readonly BankSavingsAccount[] = [
  {
    id: 'rbl',
    name: 'RBL Bank',
    shortName: 'RBL Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/rbl.svg',
    officialUrl: 'https://www.rblbank.com/interest-rates',
    savingsRate: 4.25,
    seniorSavingsBonus: 0.25,
    rateSlabNote: 'Up to 7.50% on higher slabs',
    minBalanceLabel: '₹5,000 AMB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'idfc',
    name: 'IDFC FIRST Bank',
    shortName: 'IDFC FIRST',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/idfc.svg',
    officialUrl: 'https://www.idfcfirstbank.com/personal-banking/accounts/savings-account/interest-rate',
    savingsRate: 3.5,
    seniorSavingsBonus: 0.25,
    rateSlabNote: 'Up to 7.25% above ₹5L slab',
    minBalanceLabel: '₹0 BSBDA / ₹10,000',
    zeroBalanceAvailable: true,
    autoSweepAvailable: true,
  },
  {
    id: 'indusind',
    name: 'IndusInd Bank',
    shortName: 'IndusInd',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/indusind.svg',
    officialUrl: 'https://www.indusind.com/in/en/personal/rates.html',
    savingsRate: 3.5,
    seniorSavingsBonus: 0.25,
    rateSlabNote: 'Up to 6.75% on higher tiers',
    minBalanceLabel: '₹10,000 AMB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'yes',
    name: 'YES Bank',
    shortName: 'YES Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/yes.svg',
    officialUrl: 'https://www.yesbank.in/personal-banking/yes-individual/savings-account',
    savingsRate: 3.25,
    seniorSavingsBonus: 0.25,
    rateSlabNote: 'Up to 7.00% on ₹10L+ tier',
    minBalanceLabel: '₹10,000 AMB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'bandhan',
    name: 'Bandhan Bank',
    shortName: 'Bandhan Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/bandhan.svg',
    officialUrl: 'https://bandhanbank.com/rates-charges',
    savingsRate: 3.0,
    seniorSavingsBonus: 0.25,
    rateSlabNote: 'Up to 7.00% above ₹10L',
    minBalanceLabel: '₹5,000 MAB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/kotak.svg',
    officialUrl: 'https://www.kotak.com/en/personal-banking/accounts/savings-account/interest-rate.html',
    savingsRate: 3.0,
    seniorSavingsBonus: 0,
    rateSlabNote: '811 zero-balance option available',
    minBalanceLabel: '₹0 / ₹10,000',
    zeroBalanceAvailable: true,
    autoSweepAvailable: true,
  },
  {
    id: 'federal',
    name: 'Federal Bank',
    shortName: 'Federal Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/federal.svg',
    officialUrl: 'https://www.federalbank.co.in/deposit-rate',
    savingsRate: 3.0,
    seniorSavingsBonus: 0,
    rateSlabNote: 'Repo-linked higher slabs',
    minBalanceLabel: '₹5,000 AMB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    shortName: 'HDFC Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/hdfc.svg',
    officialUrl: 'https://www.hdfcbank.com/personal/save/accounts/savings-accounts',
    savingsRate: 3.0,
    seniorSavingsBonus: 0,
    rateSlabNote: '3.50% on ₹50L+ balance',
    minBalanceLabel: '₹10,000 AMB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    shortName: 'ICICI Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/icici.svg',
    officialUrl: 'https://www.icicibank.com/personal-banking/accounts/savings-account',
    savingsRate: 3.0,
    seniorSavingsBonus: 0,
    rateSlabNote: '3.50% on ₹50L+ balance',
    minBalanceLabel: '₹10,000 MAB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    shortName: 'Axis Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/axis.svg',
    officialUrl: 'https://www.axisbank.com/interest-rate-on-savings-account',
    savingsRate: 3.0,
    seniorSavingsBonus: 0,
    rateSlabNote: '3.50% on ₹50L+ balance',
    minBalanceLabel: '₹10,000 MAB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    shortName: 'Canara Bank',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/canara.svg',
    officialUrl: 'https://canarabank.com/User_page.aspx?othlink=9',
    savingsRate: 2.9,
    seniorSavingsBonus: 0,
    rateSlabNote: 'Up to 4.00% on ₹5Cr+ slab',
    minBalanceLabel: '₹2,000 MAB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'bob',
    name: 'Bank of Baroda',
    shortName: 'Bank of Baroda',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/bob.svg',
    officialUrl: 'https://www.bankofbaroda.in/interest-rate-and-service-charges/savings-account-interest-rate',
    savingsRate: 2.75,
    seniorSavingsBonus: 0,
    rateSlabNote: 'Up to 3.35% on higher tiers',
    minBalanceLabel: '₹0 BSBDA / ₹2,000',
    zeroBalanceAvailable: true,
    autoSweepAvailable: true,
  },
  {
    id: 'union',
    name: 'Union Bank of India',
    shortName: 'Union Bank',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/union.svg',
    officialUrl: 'https://www.unionbankofindia.co.in/english/saving-interest-rate.aspx',
    savingsRate: 2.75,
    seniorSavingsBonus: 0,
    rateSlabNote: 'Up to 3.55% on higher tiers',
    minBalanceLabel: '₹1,000 QAB',
    zeroBalanceAvailable: false,
    autoSweepAvailable: true,
  },
  {
    id: 'sbi',
    name: 'State Bank of India',
    shortName: 'SBI',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/sbi.svg',
    officialUrl: 'https://sbi.co.in/web/interest-rates/savings-bank-deposits',
    savingsRate: 2.7,
    seniorSavingsBonus: 0,
    rateSlabNote: '3.00% on ₹10Cr+ balances',
    minBalanceLabel: '₹0 Zero-Balance',
    zeroBalanceAvailable: true,
    autoSweepAvailable: true,
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank',
    shortName: 'PNB',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/pnb.svg',
    officialUrl: 'https://www.pnbindia.in/Interest-Rates-Deposit.html',
    savingsRate: 2.7,
    seniorSavingsBonus: 0,
    rateSlabNote: '3.00% on ₹10Cr+ balances',
    minBalanceLabel: '₹0 BSBDA / ₹2,000',
    zeroBalanceAvailable: true,
    autoSweepAvailable: true,
  },
] as const;

export function calculateSavingsOffers(params: {
  principal: number;
  durationMonths: number;
  typeFilter: InstitutionType | 'ALL';
  bestFdMaturity: number | null;
  category?: CustomerCategory;
  taxSlabPercent?: number;
  zeroBalanceOnly?: boolean;
}): CalculatedSavingsOffer[] {
  const {
    principal,
    durationMonths,
    typeFilter,
    bestFdMaturity,
    category = 'REGULAR',
    taxSlabPercent = 0,
    zeroBalanceOnly = false,
  } = params;
  if (principal <= 0 || durationMonths <= 0) {
    return [];
  }

  const filteredBanks = BANK_SAVINGS_ACCOUNTS.filter((bank) => {
    if (zeroBalanceOnly && !bank.zeroBalanceAvailable) {
      return false;
    }
    if (typeFilter === 'ALL' || typeFilter === 'NBFC') {
      return true;
    }
    return bank.type === typeFilter;
  });

  const years = durationMonths / 12;
  const annualExemption =
    category === 'SENIOR' ? SECTION_80TTB_LIMIT : SECTION_80TTA_LIMIT;
  const totalExemption = annualExemption * Math.max(1, years);

  const calculated = filteredBanks.map((bank) => {
    const effectiveRate =
      bank.savingsRate + (category === 'SENIOR' ? bank.seniorSavingsBonus : 0);
    const endingBalance =
      principal * Math.pow(1 + effectiveRate / (100 * 4), 4 * years);
    const interestEarned = endingBalance - principal;
    const taxableInterest = Math.max(0, interestEarned - totalExemption);
    const postTaxInterest =
      interestEarned - (taxableInterest * Math.max(0, taxSlabPercent)) / 100;
    const postTaxBalance = principal + postTaxInterest;
    const fdExtraGain =
      bestFdMaturity !== null ? Math.max(0, bestFdMaturity - endingBalance) : null;

    return {
      bank,
      rank: 0,
      effectiveRate,
      principal,
      endingBalance,
      interestEarned,
      postTaxBalance,
      postTaxInterest,
      fdExtraGain,
    };
  });

  calculated.sort(
    (a, b) =>
      b.effectiveRate - a.effectiveRate ||
      a.bank.name.localeCompare(b.bank.name),
  );

  return calculated.map((offer, idx) => ({
    ...offer,
    rank: idx + 1,
  }));
}
