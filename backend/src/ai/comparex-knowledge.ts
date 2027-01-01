export interface KnowledgeEntry {
  id: string;
  topic: string;
  keywords: string[];
  summary: string;
  bullets: string[];
}

export const COMPAREX_KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'overview',
    topic: 'About CompareX',
    keywords: [
      'comparex',
      'website',
      'platform',
      'what is',
      'what does',
      'how it works',
      'features',
      'tools',
      'about',
      'help',
      'modules',
      'dashboard',
      'save',
      'share',
      'dark mode',
      'theme',
    ],
    summary:
      'CompareX is an Indian banking product comparison platform across Fixed Deposits & Savings (/fd-compare), Loans, EMIs & Gold Loans (/loans), and Credit Cards (/cards), with Home live highlights & RBI guides (/dashboard) and CompareX AI (/ai).',
    bullets: [
      'Home Dashboard (/dashboard): Live highest FD, lowest Home Loan & best cashback highlights, quick FD/EMI/Gold LTV calculators, RBI consumer rule PDFs, and recent updates.',
      'FD & Savings (/fd-compare): Compare bank & NBFC Fixed Deposits (Regular/Senior, FD Ladders, post-tax & inflation real return, DICGC ₹5L split) alongside 15 bank savings accounts.',
      'Loans, EMI & Gold LTV (/loans): Compare Home, Vehicle & Personal loans by Total Borrowing Cost, simulate prepayments, and check 22K/24K Gold Loans (75% RBI LTV).',
      'Credit Cards (/cards) & Sharing: Ranks cards by Net Annual Benefit plus Two-Card Combo Optimizer, Saved/Shared links (/shared/:token), and Dark Mode.',
    ],
  },
  {
    id: 'fd-compounding',
    topic: 'Fixed Deposits, Compounding & Real Returns',
    keywords: [
      'fd',
      'fixed deposit',
      'compounding',
      'quarterly',
      'maturity',
      'senior citizen',
      'nbfc',
      'ladder',
      'rungs',
      'real return',
      'inflation',
      'shriram',
      'bajaj',
      'fd-compare',
      'crisil',
      'icra',
    ],
    summary:
      'CompareX (/fd-compare) ranks banks & NBFC FDs using quarterly compounding: Maturity = P * (1 + r/(100*4))^(4*years), with Regular/Senior toggles, 3-5 rung FD Ladders, post-tax deductions, and inflation-adjusted real returns.',
    bullets: [
      'Benchmarks include NBFCs like Shriram Finance (ICRA AA+, up to 8.25% regular / 8.75% senior) and Bajaj Finance (CRISIL AAA, up to 7.75% regular / 8.15% senior), plus DICGC-insured Public & Private banks (e.g. IDFC FIRST up to 7.50%, Bandhan up to 7.45%).',
      'FD Ladder Planner splits principal equally across 3, 4, or 5 staggered maturities for yearly liquidity + blended yield.',
      'Tax & Inflation toggle compares nominal maturity against post-tax maturity and inflation-adjusted purchasing power.',
    ],
  },
  {
    id: 'savings-accounts',
    topic: 'Savings Bank Rates, Zero-Balance & Section 80TTA/80TTB',
    keywords: [
      'savings',
      'savings account',
      'savings rate',
      'savings bank',
      'zero balance',
      'zero-balance',
      'bsbda',
      'auto-sweep',
      '80tta',
      '80ttb',
      'tax',
      'post-tax',
      'liquid',
      'kotak 811',
    ],
    summary:
      'On /fd-compare, CompareX compares 15 Indian savings banks (2.70%-4.25% base; higher balance tiers up to 7.50% p.a.) with a Zero-Balance filter and Section 80TTA (₹10,000) / 80TTB (₹50,000) post-tax comparison.',
    bullets: [
      'Sample base savings rates: SBI 2.70%, Bank of Baroda & Union Bank 2.75%, HDFC/ICICI/Axis/Kotak/Federal/Bandhan 3.00%, YES Bank 3.25%, IDFC FIRST & IndusInd 3.50%, RBL Bank 4.25% (higher slabs up to 7.00%-7.50% p.a., plus +0.25% senior spread at select private banks).',
      'Zero-Balance Only filter highlights Kotak 811, IDFC FIRST BSBDA, SBI, BoB, and PNB accounts with no minimum AMB requirement.',
      'Section 80TTA exempts up to ₹10,000/yr of savings interest for regular taxpayers; Section 80TTB exempts up to ₹50,000/yr across savings + FD interest for senior citizens.',
    ],
  },
  {
    id: 'dicgc',
    topic: 'DICGC ₹5 Lakh Insurance Split',
    keywords: [
      'dicgc',
      'insurance',
      '5 lakh',
      '500000',
      'safety',
      'safe',
      'split',
      'coverage',
      'limit',
    ],
    summary:
      'DICGC insures commercial bank FDs & savings up to ₹5,00,000 per depositor per bank (principal + interest); CompareX auto-suggests multi-bank splits when FD maturity crosses ₹5L.',
    bullets: [
      'Per-bank cap covers both principal and accrued interest together across FD + savings balances in that bank.',
      'NBFC deposits (such as Bajaj Finance and Shriram Finance) carry CRISIL/ICRA credit ratings instead of DICGC insurance.',
    ],
  },
  {
    id: 'loans-emi',
    topic: 'Loans, EMI Formula, Prepayment & Total Cost',
    keywords: [
      'loan',
      'loans',
      'emi',
      'home loan',
      'vehicle loan',
      'car loan',
      'personal loan',
      'processing fee',
      'borrowing cost',
      'total cost',
      'prepayment',
      'prepay',
      'tenure',
      'interest',
      'formula',
      'mortgage',
    ],
    summary:
      'CompareX (/loans) computes EMI using P * r * (1+r)^n / ((1+r)^n - 1) and ranks Home, Vehicle, and Personal Loans across banks & NBFCs by lowest Total Borrowing Cost (Principal + Total Interest + Processing Fee).',
    bullets: [
      'Monthly EMI = P * r * (1+r)^n / ((1+r)^n - 1), where r = annualRate / (12 * 100) and n = tenure in months.',
      'Offers are ranked by Total Borrowing Cost so low headline rates with high processing fees cannot hide true cost.',
      'Includes a Prepayment Simulator showing tenure reduction and interest saved from extra monthly or annual lump-sum payments.',
    ],
  },
  {
    id: 'gold-loans',
    topic: 'Gold Loans, 75% RBI LTV & CIBIL Building',
    keywords: [
      'gold',
      'gold loan',
      'ltv',
      'jewelry',
      'jewellery',
      'bullet',
      'overdraft',
      'muthoot',
      'federal',
      'canara',
      '22k',
      '24k',
      'grams',
      'low cibil',
      'build cibil',
    ],
    summary:
      'The Gold Loan section (/loans#gold-loan-section) compares EMI, Bullet, and Overdraft schemes across SBI, BoB, Canara, HDFC, ICICI, Axis, Federal Bank, and Muthoot Finance using the 75% RBI LTV cap on 22K/24K gold.',
    bullets: [
      'Rates start from 8.85% p.a. (SBI Gold Loan EMI), 9.10% (SBI Bullet), and 9.25% (Canara Overdraft), with LTV capped at 75% of 22K/24K pledged gold value.',
      'Includes required gold-grams calculator, shortfall warning above 75% LTV, and scheme-type cost breakdown modal.',
      'Secured gold loans help borrowers with CIBIL below 720 qualify more easily and build CIBIL history via regular EMIs.',
    ],
  },
  {
    id: 'cibil-score',
    topic: 'CIBIL Score Gate & Eligibility Tiers',
    keywords: [
      'cibil',
      'credit score',
      'score',
      '300',
      '900',
      'unlock',
      'eligibility',
      'eligible',
      'update cibil',
    ],
    summary:
      'Users save their CIBIL score (300-900) once per user ID to unlock /loans and /cards; tiers are 750+ Excellent, 650-749 Good, 550-649 Fair, and <550 Needs work.',
    bullets: [
      'Each loan and credit card compares your score against its minimum threshold and flags eligible vs ineligible offers clearly.',
      'Editable anytime via the "Update CIBIL" button without leaving the comparison page.',
    ],
  },
  {
    id: 'credit-cards',
    topic: 'Credit Card Benefit Matcher & Two-Card Combo',
    keywords: [
      'credit card',
      'credit cards',
      'card',
      'cards',
      'cashback',
      'rewards',
      'annual fee',
      'net benefit',
      'combo',
      'two-card',
      'break-even',
      'breakeven',
      'spend',
      'food',
      'fuel',
      'shopping',
      'travel',
      'millennia',
      'supercard',
      'atlas',
    ],
    summary:
      'The Credit Card matcher (/cards) evaluates Food, Fuel, Shopping, Travel, and Other monthly spends to rank cards by Net Annual Benefit (Annual Rewards minus Annual Fee) plus an optimal Two-Card Combo.',
    bullets: [
      'Compares HDFC Millennia, SBI Cashback Card, Bajaj Finserv RBL SuperCard, IndianOil Axis Card, and Axis Atlas.',
      'Calculates exact fee break-even monthly spend and checks minimum CIBIL eligibility for each card.',
    ],
  },
  {
    id: 'auth-otp',
    topic: 'Account Login, OTP & Saved Comparisons',
    keywords: [
      'login',
      'register',
      'signup',
      'otp',
      'password',
      'forgot',
      'remember me',
      '30 days',
      'account',
      'logout',
    ],
    summary:
      'CompareX uses HttpOnly JWT cookies with 6-digit Email or +91 SMS OTP verification (/register, /forgot-password, /verify-account) and persistent 30-day sessions.',
    bullets: [
      'Save & Share creates immutable shareable links (/shared/:token) for FD, Loan, and Credit Card comparisons.',
    ],
  },
  {
    id: 'announcements-profile',
    topic: 'Announcements, Notifications & Avatars',
    keywords: [
      'announcement',
      'banner',
      'bell',
      'notification',
      'avatar',
      'profile',
      'dismiss',
    ],
    summary:
      'Active announcements display as dismissible banners and in the Navbar bell (tracking unread state per user ID), alongside customizable user avatars.',
    bullets: [
      'Announcements show active INFO, NEW, WARNING, and SUCCESS alerts with date-window filtering.',
    ],
  },
  {
    id: 'rbi-guidelines',
    topic: 'RBI Loan Guidelines (KFS, APR & Zero Foreclosure)',
    keywords: [
      'rbi',
      'guideline',
      'guidelines',
      'regulation',
      'regulations',
      'rule',
      'rules',
      'kfs',
      'key fact statement',
      'apr',
      'foreclosure',
      'prepayment',
      'penal charge',
      'pdf',
      'handbook',
      'download',
    ],
    summary:
      'RBI mandates a Key Fact Statement (KFS) with all-in APR before loan sanction, zero foreclosure penalty on floating individual loans, non-compounding penal charges, and a digital-loan cooling-off window.',
    bullets: [
      'KFS discloses processing fees, net disbursed amount, and total cost cleanly before signing.',
      'Downloadable RBI Loan PDF (/docs/rbi-loan-kfs-guidelines.pdf) is linked on the Home dashboard.',
    ],
  },
  {
    id: 'rbi-card-rules',
    topic: 'RBI Credit Card Rules (Consent, 7-Day Closure & Minimum Due)',
    keywords: [
      'rbi',
      'guideline',
      'guidelines',
      'rule',
      'rules',
      'credit card',
      'card',
      'closure',
      'close card',
      'consent',
      'minimum due',
      'billing cycle',
      'grace period',
      'fraud',
      'pdf',
    ],
    summary:
      'RBI prohibits unconsented card activation or limit hikes, mandates closure within 7 working days (Rs 500/day penalty if delayed), and warns that paying only 5% minimum due forfeits the interest-free period.',
    bullets: [
      'Unsolicited activation or billing must be reversed twice over by the issuer.',
      'Downloadable RBI Card Rules PDF (/docs/rbi-credit-card-rules.pdf) is available on /dashboard.',
    ],
  },
  {
    id: 'rbi-ombudsman',
    topic: 'RBI Credit Report Rights & Integrated Ombudsman',
    keywords: [
      'rbi',
      'ombudsman',
      'cms',
      'complaint',
      'grievance',
      'cibil',
      'credit report',
      'credit bureau',
      'experian',
      'equifax',
      'crif',
      'dispute',
      'pdf',
      'handbook',
    ],
    summary:
      'RBI provides one free full credit report annually per bureau (CIBIL, Experian, Equifax, CRIF), requires 30-day dispute resolution (Rs 100/day penalty), and offers free Ombudsman escalation at cms.rbi.org.in.',
    bullets: [
      'Full RBI Consumer Handbook PDF is available at /docs/rbi-consumer-guidelines-handbook.pdf.',
    ],
  },
];

const GREETING_PATTERNS = [
  /^(hi|hello|hey|hii+|namaste|good morning|good afternoon|good evening)[!.\s]*$/i,
  /^(who are you|what are you|what can you do|how can you help|help|menu)[?!.\s]*$/i,
];

const BANKING_AND_PROJECT_TERMS = [
  'comparex',
  'website',
  'platform',
  'dashboard',
  'fd-compare',
  'announcement',
  'announcements',
  'notification',
  'notifications',
  'bell',
  'banner',
  'avatar',
  'otp',
  'login',
  'register',
  'signup',
  'forgot password',
  'handbook',
  'pdf',
  'bank',
  'banks',
  'banking',
  'fd',
  'fds',
  'fixed deposit',
  'fixed deposits',
  'deposit',
  'deposits',
  'maturity',
  'compounding',
  'dicgc',
  'nbfc',
  'nbfcs',
  'senior citizen',
  'crisil',
  'icra',
  'savings',
  'savings account',
  'savings bank',
  'zero balance',
  'zero-balance',
  'bsbda',
  'auto-sweep',
  '80tta',
  '80ttb',
  'tax',
  'post-tax',
  'inflation',
  'ladder',
  'interest',
  'rate',
  'rates',
  'apr',
  'repo',
  'principal',
  'tenure',
  'loan',
  'loans',
  'emi',
  'emis',
  'home loan',
  'vehicle loan',
  'car loan',
  'personal loan',
  'gold loan',
  'gold',
  'ltv',
  'mortgage',
  'borrow',
  'borrowing',
  'lender',
  'lenders',
  'processing fee',
  'foreclosure',
  'prepayment',
  'prepay',
  'kfs',
  'key fact statement',
  'penal charge',
  'penal charges',
  'credit card',
  'credit cards',
  'debit card',
  'card',
  'cards',
  'cashback',
  'reward',
  'rewards',
  'annual fee',
  'net benefit',
  'break-even',
  'breakeven',
  'two-card',
  'minimum due',
  'credit limit',
  'billing cycle',
  'grace period',
  'millennia',
  'supercard',
  'atlas',
  'lounge',
  'cibil',
  'credit score',
  'credit report',
  'credit bureau',
  'experian',
  'equifax',
  'crif',
  'rbi',
  'reserve bank',
  'ombudsman',
  'cms',
  'guideline',
  'guidelines',
  'regulation',
  'regulations',
  'sbi',
  'state bank',
  'hdfc',
  'icici',
  'axis',
  'kotak',
  'bajaj',
  'shriram',
  'baroda',
  'bob',
  'pnb',
  'indusind',
  'idfc',
  'rbl',
  'rupee',
  'rupees',
  'inr',
  'lakh',
  'crore',
  'finance',
  'financial',
  'fee',
  'fees',
  'repay',
  'repayment',
];

const CONTEXTUAL_SPEND_TERMS = [
  'food',
  'dining',
  'fuel',
  'shopping',
  'travel',
];

function containsTerm(text: string, term: string): boolean {
  if (term.includes(' ') || term.includes('-')) {
    return text.includes(term);
  }
  const pattern = new RegExp(`\\b${term}\\b`, 'i');
  return pattern.test(text);
}

export function isGreetingQuestion(question: string): boolean {
  const trimmed = question.trim();
  if (!trimmed) {
    return false;
  }
  return GREETING_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function isCompareXBankingQuestion(
  question: string,
  pageContext?: string,
): boolean {
  const normalized = question.toLowerCase().trim();
  if (!normalized) {
    return false;
  }

  if (BANKING_AND_PROJECT_TERMS.some((term) => containsTerm(normalized, term))) {
    return true;
  }

  const contextLower = (pageContext ?? '').toLowerCase();
  if (
    contextLower.includes('card') &&
    CONTEXTUAL_SPEND_TERMS.some((term) => containsTerm(normalized, term))
  ) {
    return true;
  }

  return false;
}

export function searchKnowledgeBase(
  question: string,
  limit = 2,
): KnowledgeEntry[] {
  const normalized = question.toLowerCase().trim();
  if (!normalized) {
    return COMPAREX_KNOWLEDGE_BASE.slice(0, limit);
  }

  const words = normalized.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);

  const scored = COMPAREX_KNOWLEDGE_BASE.map((entry) => {
    let score = 0;
    for (const kw of entry.keywords) {
      if (containsTerm(normalized, kw)) {
        score += kw.includes(' ') || kw.includes('-') ? 5 : 3;
      } else if (words.some((word) => word === kw || kw.startsWith(word))) {
        score += 1;
      }
    }
    return { entry, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return [COMPAREX_KNOWLEDGE_BASE[0]];
  }

  return scored.slice(0, limit).map((item) => item.entry);
}
