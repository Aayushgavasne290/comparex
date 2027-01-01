export type AiFaqCategory =
  | 'ALL'
  | 'PLATFORM'
  | 'FD_SAVINGS'
  | 'LOANS_EMI'
  | 'CARDS_CIBIL'
  | 'RBI';

export interface StructuredAiFaq {
  id: string;
  category: Exclude<AiFaqCategory, 'ALL'>;
  categoryLabel: string;
  question: string;
  summary: string;
  points: readonly string[];
  routePath: string;
  routeLabel: string;
  aiPrompt: string;
}

export const AI_FAQ_CATEGORIES: readonly {
  value: AiFaqCategory;
  label: string;
}[] = [
  { value: 'ALL', label: 'All Topics' },
  { value: 'PLATFORM', label: 'What CompareX Does' },
  { value: 'FD_SAVINGS', label: 'FD & Savings Banks' },
  { value: 'LOANS_EMI', label: 'Loans, EMI & Gold LTV' },
  { value: 'CARDS_CIBIL', label: 'Cards & CIBIL' },
  { value: 'RBI', label: 'RBI Guidelines' },
] as const;

export const STRUCTURED_AI_FAQS: readonly StructuredAiFaq[] = [
  {
    id: 'platform-overview',
    category: 'PLATFORM',
    categoryLabel: 'What CompareX Does',
    question: 'What does CompareX do and what tools are included?',
    summary:
      'CompareX compares Indian banking products using transparent math—ranking deposits, loans, and credit cards by real net rupee outcome.',
    points: [
      'Home Dashboard (/dashboard): Live highest FD, lowest home loan, best cashback, Quick FD/EMI/Gold LTV calculators, and downloadable RBI rule handbooks.',
      'FD & Savings (/fd-compare): Bank & NBFC FD compounding, FD Ladders, Tax/Inflation real returns, DICGC Rs 5L split, and 15 savings banks.',
      'Loans & Gold LTV (/loans): Home, Vehicle, Personal & Gold Loans ranked by Total Borrowing Cost plus a Prepayment Simulator.',
      'Credit Cards (/cards) & Sharing: Net Annual Benefit ranking, Two-Card Combo optimizer, and shareable links (/shared/:token).',
    ],
    routePath: '/dashboard',
    routeLabel: 'Open Home Dashboard',
    aiPrompt: 'What does the CompareX website do?',
  },
  {
    id: 'fd-compounding',
    category: 'FD_SAVINGS',
    categoryLabel: 'FD & Savings Banks',
    question: 'How are Fixed Deposit maturity, FD ladders, and real returns calculated?',
    summary:
      'FDs use quarterly compounding P × (1 + r / 400)^(4 × years), ranked from highest net maturity across Public, Private, and NBFC schedules.',
    points: [
      'Senior Citizen mode unlocks higher bank & NBFC slabs (up to 8.75% p.a. on top NBFCs like Shriram Finance).',
      'FD Ladder Planner splits a lump sum across 3, 4, or 5 staggered maturities for yearly liquidity + blended yield.',
      'Tax & Inflation toggle deducts your tax slab and CPI inflation to display true purchasing power at maturity.',
    ],
    routePath: '/fd-compare',
    routeLabel: 'Compare FD Rates',
    aiPrompt: 'How do Fixed Deposit compounding and FD ladders work on CompareX?',
  },
  {
    id: 'savings-80tta',
    category: 'FD_SAVINGS',
    categoryLabel: 'FD & Savings Banks',
    question: 'How do Indian savings banks, Zero-Balance filter, and Section 80TTA work?',
    summary:
      'CompareX evaluates 15 Indian savings banks (2.70%–4.25% base; higher tiers up to 7.50% p.a.) with quarterly interest credit alongside your best FD.',
    points: [
      'Zero-Balance Only filter highlights BSBDA and digital accounts (Kotak 811, IDFC FIRST, SBI, BoB, PNB) requiring Rs 0 minimum AMB.',
      'Section 80TTA exempts up to Rs 10,000/yr of savings interest for regular taxpayers; Section 80TTB exempts Rs 50,000/yr across savings + FD for seniors.',
      'Auto-Sweep indicators show which banks sweep idle balance above a threshold into higher-yield FDs.',
    ],
    routePath: '/fd-compare#savings-comparison',
    routeLabel: 'Compare Savings Banks',
    aiPrompt: 'Compare Indian bank savings rates, zero-balance accounts, and Section 80TTA',
  },
  {
    id: 'dicgc-insurance',
    category: 'FD_SAVINGS',
    categoryLabel: 'FD & Savings Banks',
    question: 'How does DICGC ₹5 lakh insurance split deposits safely?',
    summary:
      'DICGC insures up to Rs 5,00,000 per depositor per commercial bank covering principal plus accrued interest across FDs and savings.',
    points: [
      'If your projected FD maturity exceeds Rs 5,00,000, CompareX alerts you and calculates an optimal multi-bank split.',
      'NBFC deposits (Bajaj Finance, Shriram Finance) carry CRISIL/ICRA credit ratings instead of DICGC insurance.',
    ],
    routePath: '/fd-compare',
    routeLabel: 'Check DICGC Safety Split',
    aiPrompt: 'How does DICGC Rs 5 lakh insurance split work on CompareX?',
  },
  {
    id: 'loans-emi-cost',
    category: 'LOANS_EMI',
    categoryLabel: 'Loans, EMI & Gold LTV',
    question: 'How are EMIs calculated and why rank loans by Total Borrowing Cost?',
    summary:
      'Monthly EMI uses P × r × (1+r)^n / ((1+r)^n − 1), while ranking adds processing fees so hidden charges never mislead you.',
    points: [
      'Total Borrowing Cost = Principal + Lifetime Interest + Processing Fee.',
      'Example: A 0.15% lower interest rate with a 1% processing fee can still cost more overall than a zero-fee bank offer.',
      'Prepayment Simulator lets you test extra monthly payments or annual lump sums to cut years off your loan.',
    ],
    routePath: '/loans',
    routeLabel: 'Compare Loans & EMIs',
    aiPrompt: 'How are Loan EMIs calculated and why does Total Borrowing Cost matter?',
  },
  {
    id: 'gold-loan-ltv',
    category: 'LOANS_EMI',
    categoryLabel: 'Loans, EMI & Gold LTV',
    question: 'How do Gold Loan 75% RBI LTV and CIBIL score building work?',
    summary:
      'Gold Loans cap borrowing at 75% of 22K/24K gold market value across EMI, Bullet Maturity, and Overdraft schemes starting at 8.85% p.a.',
    points: [
      'CompareX computes your exact maximum loan from entered grams and alerts you if requested cash exceeds the 75% RBI LTV cap.',
      'Because gold acts as collateral, borrowers with CIBIL under 720 qualify more easily and build positive CIBIL history via regular EMIs.',
    ],
    routePath: '/loans#gold-loan-section',
    routeLabel: 'Open Gold Loan Tool',
    aiPrompt: 'How does a Gold Loan 75% LTV help build a low CIBIL score?',
  },
  {
    id: 'credit-cards-combo',
    category: 'CARDS_CIBIL',
    categoryLabel: 'Cards & CIBIL',
    question: 'How are Credit Cards ranked and how does the Two-Card Combo work?',
    summary:
      'Cards are ranked by Net Annual Benefit (Annual Rewards − Annual Fee) tailored to your Food, Fuel, Shopping, Travel, and Other monthly spends.',
    points: [
      'Includes HDFC Millennia, SBI Cashback Card, Bajaj Finserv RBL SuperCard, IndianOil Axis Card, and Axis Atlas.',
      'Break-Even Spend calculates the exact monthly spend needed to recover a card’s annual fee.',
      'Two-Card Combo pairs two complementary cards so everyday categories and fuel/travel each earn peak reward rates.',
    ],
    routePath: '/cards',
    routeLabel: 'Open Card Matcher',
    aiPrompt: 'How does CompareX rank credit cards and calculate the Two-Card Combo?',
  },
  {
    id: 'cibil-gate',
    category: 'CARDS_CIBIL',
    categoryLabel: 'Cards & CIBIL',
    question: 'Why does CompareX ask for my CIBIL score before showing Loans and Cards?',
    summary:
      'Saving your CIBIL score (300–900) filters real bank/NBFC eligibility so you immediately see which lenders and cards match your credit profile.',
    points: [
      'Score tiers: 750+ Excellent, 650–749 Good, 550–649 Fair, below 550 Needs work.',
      'Stored safely per user ID in your browser and editable anytime via "Update CIBIL".',
    ],
    routePath: '/loans',
    routeLabel: 'Check CIBIL Eligibility',
    aiPrompt: 'Why do I need a CIBIL score on CompareX for loans and cards?',
  },
  {
    id: 'rbi-protections',
    category: 'RBI',
    categoryLabel: 'RBI Guidelines',
    question: 'What key RBI rules protect loan borrowers and credit card holders?',
    summary:
      'RBI consumer mandates ensure clear Key Fact Statements (APR), zero floating foreclosure fees, 7-day card closure, and free Ombudsman escalation.',
    points: [
      'Loans: Mandatory KFS with all-in APR, zero foreclosure fee on floating individual loans, and no compounding of late penal charges.',
      'Credit Cards: Issuers cannot activate cards without consent and must close cleared cards within 7 working days (Rs 500/day penalty).',
      'Credit Reports: 1 free report per year per bureau; resolve disputes in 30 days or escalate free at cms.rbi.org.in.',
    ],
    routePath: '/dashboard#rbi-guidelines',
    routeLabel: 'Read RBI Handbooks',
    aiPrompt: 'What are the key RBI KFS loan and credit card protection rules?',
  },
];
