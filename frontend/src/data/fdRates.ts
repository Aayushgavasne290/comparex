export type InstitutionType = 'PUBLIC_BANK' | 'PRIVATE_BANK' | 'NBFC';
export type CustomerCategory = 'REGULAR' | 'SENIOR';
export type DurationUnit = 'YEARS' | 'MONTHS';

export interface FdRateSlab {
  minMonths: number;
  maxMonths: number;
  label: string;
  regularRate: number;
  seniorRate: number;
}

export interface BankFdInstitution {
  id: string;
  name: string;
  shortName: string;
  type: InstitutionType;
  logoPath: string;
  officialUrl: string;
  ratingLabel: string;
  compoundingPerYear: number;
  lastUpdated: string;
  slabs: FdRateSlab[];
}

export interface CalculatedFdOffer {
  institution: BankFdInstitution;
  rate: number;
  slabLabel: string;
  principal: number;
  maturityAmount: number;
  interestEarned: number;
}

export const BANK_FD_INSTITUTIONS: BankFdInstitution[] = [
  {
    id: 'shriram',
    name: 'Shriram Finance',
    shortName: 'Shriram Finance',
    type: 'NBFC',
    logoPath: '/logos/shriram.svg',
    officialUrl: 'https://www.shriramfinance.in/fixed-deposit',
    ratingLabel: 'ICRA AA+',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 24, maxMonths: 35, label: '24–35 months', regularRate: 7.75, seniorRate: 8.25 },
      { minMonths: 36, maxMonths: 60, label: '36–60 months', regularRate: 8.25, seniorRate: 8.75 },
    ],
  },
  {
    id: 'bajaj',
    name: 'Bajaj Finance',
    shortName: 'Bajaj Finance',
    type: 'NBFC',
    logoPath: '/logos/bajaj.svg',
    officialUrl: 'https://www.bajajfinserv.in/fixed-deposit',
    ratingLabel: 'CRISIL AAA',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 12, maxMonths: 14, label: '12–14 months', regularRate: 6.8, seniorRate: 7.2 },
      { minMonths: 15, maxMonths: 23, label: '15–23 months', regularRate: 7.0, seniorRate: 7.4 },
      { minMonths: 24, maxMonths: 60, label: '24–60 months', regularRate: 7.75, seniorRate: 8.15 },
    ],
  },
  {
    id: 'idfc',
    name: 'IDFC FIRST Bank',
    shortName: 'IDFC FIRST',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/idfc.svg',
    officialUrl: 'https://www.idfcfirstbank.com/personal-banking/deposits/fixed-deposit',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.5, seniorRate: 7.0 },
      { minMonths: 12, maxMonths: 16, label: '12–16 months', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 17, maxMonths: 24, label: '17–24 months', regularRate: 7.5, seniorRate: 8.0 },
      { minMonths: 25, maxMonths: 59, label: '25–59 months', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 7.0, seniorRate: 7.5 },
    ],
  },
  {
    id: 'bandhan',
    name: 'Bandhan Bank',
    shortName: 'Bandhan Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/bandhan.svg',
    officialUrl: 'https://bandhanbank.com/personal/deposits/fixed-deposits',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.5, seniorRate: 6.0 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 7.45, seniorRate: 7.95 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 5.85, seniorRate: 6.6 },
    ],
  },
  {
    id: 'yes',
    name: 'YES Bank',
    shortName: 'YES Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/yes.svg',
    officialUrl: 'https://www.yesbank.in/personal-banking/yes-individual/deposits/fixed-deposit',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.75, seniorRate: 5.25 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.0, seniorRate: 6.5 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 18, maxMonths: 35, label: '18–35 months', regularRate: 7.5, seniorRate: 8.0 },
      { minMonths: 36, maxMonths: 59, label: '36–59 months', regularRate: 7.25, seniorRate: 7.75 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.5 },
    ],
  },
  {
    id: 'indusind',
    name: 'IndusInd Bank',
    shortName: 'IndusInd Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/indusind.svg',
    officialUrl: 'https://www.indusind.com/in/en/personal/deposits/fixed-deposit.html',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.75, seniorRate: 5.25 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.25, seniorRate: 6.75 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 18, maxMonths: 35, label: '18–35 months', regularRate: 7.25, seniorRate: 7.85 },
      { minMonths: 36, maxMonths: 59, label: '36–59 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 7.0, seniorRate: 7.5 },
    ],
  },
  {
    id: 'rbl',
    name: 'RBL Bank',
    shortName: 'RBL Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/rbl.svg',
    officialUrl: 'https://www.rblbank.com/personal-banking/deposits/fixed-deposits',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.75, seniorRate: 5.25 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.25, seniorRate: 6.75 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.9, seniorRate: 7.4 },
      { minMonths: 18, maxMonths: 59, label: '18–59 months', regularRate: 7.0, seniorRate: 7.5 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak Mahindra',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/kotak.svg',
    officialUrl: 'https://www.kotak.com/en/personal-banking/deposits/fixed-deposit.html',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.65, seniorRate: 6.15 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.6, seniorRate: 7.35 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 7.0, seniorRate: 7.75 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.8, seniorRate: 7.35 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    shortName: 'HDFC Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/hdfc.svg',
    officialUrl: 'https://www.hdfcbank.com/personal/save/deposits/fixed-deposit',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 20, label: '12–20 months', regularRate: 6.6, seniorRate: 7.1 },
      { minMonths: 21, maxMonths: 24, label: '21–24 months', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 25, maxMonths: 59, label: '2–5 years', regularRate: 6.9, seniorRate: 7.5 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    shortName: 'ICICI Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/icici.svg',
    officialUrl: 'https://www.icicibank.com/personal-banking/deposits/fixed-deposit',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.85, seniorRate: 6.35 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.6, seniorRate: 7.1 },
      { minMonths: 18, maxMonths: 24, label: '18–24 months', regularRate: 6.65, seniorRate: 7.2 },
      { minMonths: 25, maxMonths: 36, label: '2–3 years', regularRate: 6.9, seniorRate: 7.5 },
      { minMonths: 37, maxMonths: 120, label: '3–10 years', regularRate: 6.75, seniorRate: 7.25 },
    ],
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    shortName: 'Axis Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/axis.svg',
    officialUrl: 'https://www.axisbank.com/retail/deposits/fixed-deposits',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.65, seniorRate: 7.15 },
      { minMonths: 18, maxMonths: 23, label: '18–23 months', regularRate: 6.75, seniorRate: 7.5 },
      { minMonths: 24, maxMonths: 120, label: '2–10 years', regularRate: 6.9, seniorRate: 7.65 },
    ],
  },
  {
    id: 'federal',
    name: 'Federal Bank',
    shortName: 'Federal Bank',
    type: 'PRIVATE_BANK',
    logoPath: '/logos/federal.svg',
    officialUrl: 'https://www.federalbank.co.in/deposit-rate',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.85 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.35 },
      { minMonths: 12, maxMonths: 17, label: '12–17 months', regularRate: 6.8, seniorRate: 7.4 },
      { minMonths: 18, maxMonths: 24, label: '18–24 months', regularRate: 7.05, seniorRate: 7.65 },
      { minMonths: 25, maxMonths: 120, label: '2–10 years', regularRate: 6.5, seniorRate: 7.1 },
    ],
  },
  {
    id: 'bob',
    name: 'Bank of Baroda',
    shortName: 'Bank of Baroda',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/bob.svg',
    officialUrl: 'https://www.bankofbaroda.in/interest-rate-and-service-charges/deposits-interest-rates',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.85, seniorRate: 7.35 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 6.95, seniorRate: 7.45 },
      { minMonths: 36, maxMonths: 120, label: '3–10 years', regularRate: 6.5, seniorRate: 7.0 },
    ],
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank',
    shortName: 'PNB',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/pnb.svg',
    officialUrl: 'https://www.pnbindia.in/Interest-Rates-Deposit.html',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 6.0, seniorRate: 6.5 },
      { minMonths: 12, maxMonths: 35, label: '1–3 years', regularRate: 6.8, seniorRate: 7.3 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.5, seniorRate: 7.0 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.5, seniorRate: 7.3 },
    ],
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    shortName: 'Canara Bank',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/canara.svg',
    officialUrl: 'https://canarabank.com/User_page.aspx?othlink=9',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.25, seniorRate: 4.75 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.85, seniorRate: 7.35 },
      { minMonths: 24, maxMonths: 59, label: '2–5 years', regularRate: 6.75, seniorRate: 7.25 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.5, seniorRate: 7.0 },
    ],
  },
  {
    id: 'union',
    name: 'Union Bank of India',
    shortName: 'Union Bank',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/union.svg',
    officialUrl: 'https://www.unionbankofindia.co.in/english/interest-rate.aspx',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.35, seniorRate: 4.85 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.5, seniorRate: 6.0 },
      { minMonths: 12, maxMonths: 35, label: '1–3 years', regularRate: 6.4, seniorRate: 6.9 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.3, seniorRate: 6.8 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.15, seniorRate: 6.65 },
    ],
  },
  {
    id: 'sbi',
    name: 'State Bank of India',
    shortName: 'State Bank of India',
    type: 'PUBLIC_BANK',
    logoPath: '/logos/sbi.svg',
    officialUrl: 'https://sbi.co.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits',
    ratingLabel: 'DICGC Insured',
    compoundingPerYear: 4,
    lastUpdated: 'Mar 2026',
    slabs: [
      { minMonths: 1, maxMonths: 5, label: '1–5 months', regularRate: 4.5, seniorRate: 5.0 },
      { minMonths: 6, maxMonths: 11, label: '6–11 months', regularRate: 5.75, seniorRate: 6.25 },
      { minMonths: 12, maxMonths: 23, label: '12–23 months', regularRate: 6.25, seniorRate: 6.75 },
      { minMonths: 24, maxMonths: 35, label: '2–3 years', regularRate: 6.4, seniorRate: 6.9 },
      { minMonths: 36, maxMonths: 59, label: '3–5 years', regularRate: 6.3, seniorRate: 6.8 },
      { minMonths: 60, maxMonths: 120, label: '5–10 years', regularRate: 6.05, seniorRate: 7.05 },
    ],
  },
];

export const INSTITUTION_TYPE_LABELS: Record<InstitutionType, string> = {
  PUBLIC_BANK: 'Public Bank',
  PRIVATE_BANK: 'Private Bank',
  NBFC: 'NBFC',
};

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function calculateFdOffers(params: {
  principal: number;
  durationMonths: number;
  category: CustomerCategory;
  typeFilter: InstitutionType | 'ALL';
}): CalculatedFdOffer[] {
  const { principal, durationMonths, category, typeFilter } = params;
  if (principal <= 0 || durationMonths <= 0) {
    return [];
  }

  const years = durationMonths / 12;
  const offers: CalculatedFdOffer[] = [];

  for (const institution of BANK_FD_INSTITUTIONS) {
    if (typeFilter !== 'ALL' && institution.type !== typeFilter) {
      continue;
    }

    const slab = institution.slabs.find(
      (s) => durationMonths >= s.minMonths && durationMonths <= s.maxMonths,
    );
    if (!slab) {
      continue;
    }

    const rate = category === 'SENIOR' ? slab.seniorRate : slab.regularRate;
    const n = institution.compoundingPerYear;
    const maturityAmount =
      principal * Math.pow(1 + rate / (100 * n), n * years);
    const interestEarned = maturityAmount - principal;

    offers.push({
      institution,
      rate,
      slabLabel: slab.label,
      principal,
      maturityAmount,
      interestEarned,
    });
  }

  return offers.sort((a, b) => {
    if (b.maturityAmount !== a.maturityAmount) {
      return b.maturityAmount - a.maturityAmount;
    }
    return b.rate - a.rate;
  });
}
