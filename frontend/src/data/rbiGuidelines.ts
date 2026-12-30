import { AnnouncementItem } from '../api/announcements';

export type RbiCategory =
  | 'Deposits'
  | 'Loans'
  | 'Credit Cards'
  | 'Grievance & Credit';

export interface RbiGuidelineRule {
  id: string;
  category: RbiCategory;
  badge: string;
  title: string;
  summary: string;
  highlights: readonly string[];
  pdfUrl: string;
  officialLabel: string;
  officialUrl: string;
}

export const RBI_HANDBOOK_PDF_URL =
  '/docs/rbi-consumer-guidelines-handbook.pdf';

export const RBI_GUIDELINES: readonly RbiGuidelineRule[] = [
  {
    id: 'rbi-dicgc',
    category: 'Deposits',
    badge: 'DICGC Protection',
    title: 'Bank FDs insured up to ₹5 Lakh per bank',
    summary:
      'Deposits in scheduled commercial and co-operative banks are insured up to ₹5,00,000 per depositor (principal + interest combined) per bank.',
    highlights: [
      'Split large FDs across separate banks to keep each deposit under ₹5 lakh.',
      'NBFC fixed deposits are not DICGC-insured—verify credit ratings like AAA/AA+.',
      'Check quarterly compounding and premature withdrawal penalty before locking in.',
    ],
    pdfUrl: '/docs/rbi-deposit-dicgc-guidelines.pdf',
    officialLabel: 'DICGC Official Guide',
    officialUrl: 'https://www.dicgc.org.in/',
  },
  {
    id: 'rbi-kfs-loans',
    category: 'Loans',
    badge: 'KFS & Zero Foreclosure',
    title: 'Key Fact Statement (KFS) & zero prepayment penalty',
    summary:
      'RBI requires lenders to share a standardized Key Fact Statement showing the true Annual Percentage Rate (APR) and all fees before you sign.',
    highlights: [
      'Floating-rate individual loans carry zero foreclosure or part-prepayment fees.',
      'Compare total borrowing cost (EMI + processing fee), not headline rate alone.',
      'Penal charges for late payment cannot be capitalized or compounded.',
    ],
    pdfUrl: '/docs/rbi-loan-kfs-guidelines.pdf',
    officialLabel: 'RBI Consumer Guidelines',
    officialUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'rbi-cards',
    category: 'Credit Cards',
    badge: 'Cardholder Rights',
    title: 'Consent, 7-day closure & minimum-due caution',
    summary:
      'Issuers cannot activate unsolicited cards or upgrades without explicit consent, and must close a card within 7 working days once dues are cleared.',
    highlights: [
      'Paying only the 5% minimum due triggers 36%–42% p.a. interest on remaining balance.',
      'Unwanted cards activated without consent face reversal plus twice the charges billed.',
      'Report unauthorized transactions immediately to limit liability under RBI rules.',
    ],
    pdfUrl: '/docs/rbi-credit-card-rules.pdf',
    officialLabel: 'RBI Card Master Direction',
    officialUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'rbi-ombudsman',
    category: 'Grievance & Credit',
    badge: 'CIBIL & Redressal',
    title: 'Free annual credit report & RBI Ombudsman',
    summary:
      'Every borrower is entitled to one free full credit report per year from each credit bureau and free escalation if a bank ignores a complaint.',
    highlights: [
      'Banks must notify you when checking your credit report or rejecting a loan.',
      'Credit bureaus must resolve disputed CIBIL errors within 30 days.',
      'Escalate unresolved bank complaints (after 30 days) free on RBI CMS.',
    ],
    pdfUrl: '/docs/rbi-credit-report-ombudsman-guide.pdf',
    officialLabel: 'RBI Complaint Portal (CMS)',
    officialUrl: 'https://cms.rbi.org.in/',
  },
] as const;

export const RBI_NOTIFICATION_UPDATES: readonly AnnouncementItem[] = [
  {
    id: 'feature-gold-loan-cibil',
    title: 'Credit Tip: Build a Strong CIBIL Score via Gold Loan',
    message:
      'Many borrowers with low CIBIL scores use secured Gold Loans (up to 75% RBI LTV), pay monthly EMIs regularly, and build a positive CIBIL track record.',
    type: 'SUCCESS',
    isActive: true,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-12-30T14:30:00.000Z',
  },
  {
    id: 'rbi-guideline-kfs',
    title: 'RBI Guideline: Key Fact Statement (KFS) for Loans',
    message:
      'Lenders must disclose all-in APR, processing fees, and penal charges upfront in a KFS—with zero foreclosure penalty on floating-rate individual loans.',
    type: 'NEW',
    isActive: true,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-12-25T08:30:00.000Z',
  },
  {
    id: 'rbi-guideline-cards',
    title: 'RBI Rule: 7-Day Card Closure & Minimum Due Alert',
    message:
      'Banks must close credit cards within 7 working days of request (with no pending dues) and clearly warn against paying only the minimum amount due.',
    type: 'WARNING',
    isActive: true,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-12-24T14:00:00.000Z',
  },
  {
    id: 'rbi-guideline-dicgc',
    title: 'RBI / DICGC Rule: ₹5 Lakh Deposit Insurance Limit',
    message:
      'Bank FDs up to ₹5,00,000 per depositor per bank are DICGC-insured. Split larger deposits across banks or check credit ratings for NBFC FDs.',
    type: 'INFO',
    isActive: true,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-12-23T10:00:00.000Z',
  },
] as const;
