export interface KnowledgeEntry {
  id: string;
  topic: string;
  keywords: string[];
  summary: string;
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
      'how it works',
      'features',
      'tools',
      'about',
      'help',
      'banks',
      'sbi',
      'hdfc',
      'icici',
      'axis',
      'kotak',
      'bajaj',
      'baroda',
      'dashboard',
    ],
    summary:
      'CompareX is an Indian banking product comparison platform covering Fixed Deposits (/fd-compare), Loans & EMI (/loans), and Credit Cards (/cards) across leading institutions like SBI, HDFC Bank, ICICI Bank, Axis Bank, Kotak Mahindra, Bank of Baroda, and Bajaj Finance. After signing in, the Home dashboard (/dashboard) shows live best rates, recent updates, RBI consumer rule cards with downloadable PDFs, and quick links to all three tools.',
  },
  {
    id: 'fd-compounding',
    topic: 'Fixed Deposits & Compounding',
    keywords: [
      'fd',
      'fixed deposit',
      'compounding',
      'quarterly',
      'maturity',
      'senior citizen',
      'nbfc',
      'bank',
      'deposit',
      'fd-compare',
      'interest',
      'principal',
      'tenure',
      'crisil',
      'icra',
    ],
    summary:
      'The Fixed Deposit tool (/fd-compare) compares leading Indian banks and NBFCs using quarterly compounding: Maturity = Principal * (1 + r / (100 * 4))^(4 * years). You can toggle Regular vs Senior Citizen rates and filter by Public Bank, Private Bank, or NBFC.',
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
      'DICGC insures bank deposits up to ₹5,00,000 per depositor per bank (principal plus interest). On /fd-compare, if an FD maturity exceeds ₹5,00,000, CompareX shows a DICGC safety check and suggests splitting the deposit across multiple banks to stay within insured limits (note: NBFC deposits like Bajaj Finance or Shriram Finance are rated by CRISIL/ICRA, not DICGC-insured).',
  },
  {
    id: 'loans-emi',
    topic: 'Loans & EMI Comparison',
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
      'tenure',
      'interest',
      'principal',
      'mortgage',
    ],
    summary:
      'CompareX (/loans) compares Home Loans, Vehicle/Car Loans, and Personal Loans across banks and NBFCs like Bajaj Finance, SBI, Bank of Baroda, HDFC Bank, ICICI Bank, Kotak Mahindra Bank, and Axis Bank. Monthly EMI uses P * r * (1+r)^n / ((1+r)^n - 1), and offers are ranked by lowest Total Borrowing Cost (Principal + Total Interest + Processing Fee) with eligibility flagged by each lender\'s minimum CIBIL score.',
  },
  {
    id: 'cibil-score',
    topic: 'CIBIL Score Gate',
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
      'Logged-in users enter their CIBIL score (300–900) once to unlock Loans & EMI (/loans) and Credit Cards (/cards). It is saved per user ID in browser storage and can be edited anytime via the "Update CIBIL" button. Scores 750+ are marked Excellent, 650–749 Good, 550–649 Fair, and below 550 Needs work; offers requiring a higher score are flagged clearly.',
  },
  {
    id: 'credit-cards',
    topic: 'Credit Card Benefit Matcher',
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
      'The Credit Card Benefit Matcher (/cards) evaluates cards such as HDFC Millennia, Bajaj Finserv RBL SuperCard, SBI Cashback Card, IndianOil Axis Card, and Axis Atlas across monthly Food, Fuel, Shopping, Travel, and Other spends. It calculates estimated annual rewards, subtracts the annual fee to rank by Net Annual Benefit, displays fee break-even monthly spend, suggests an optimal Two-Card Combo, and checks minimum CIBIL eligibility.',
  },
  {
    id: 'auth-otp',
    topic: 'Login, OTP & Account Security',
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
      'CompareX uses HttpOnly JWT cookie authentication. New accounts verify a 6-digit OTP sent to their chosen Email (Gmail) or Mobile (+91 E.164 SMS) during registration (/register), and password resets (/forgot-password) and account verification (/verify-account) also deliver OTPs via Email or SMS. On /login, checking "Keep me logged in for 30 days" issues a persistent 30-day session cookie.',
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
      'Active announcements appear as a dismissible top banner (remembered per announcement ID) and inside the Navbar notification bell (which tracks unread items per user ID). You can choose an anime avatar after signup or from the Navbar dropdown.',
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
      'loan',
      'home loan',
      'pdf',
      'handbook',
      'download',
    ],
    summary:
      'Under RBI loan guidelines, every bank and NBFC must provide a standardized Key Fact Statement (KFS) showing the all-in Annual Percentage Rate (APR), processing fee, and charges before loan sanction. Floating-rate individual loans carry zero foreclosure or part-prepayment penalties, late-payment penal charges cannot be compounded, and digital loans provide a cooling-off exit window. See the RBI Loan PDF (/docs/rbi-loan-kfs-guidelines.pdf) on the Home page.',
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
      'Under RBI Credit Card Master Directions, issuers cannot activate cards or raise credit limits without explicit consent (unsolicited billing must be reversed twice over) and must close a card within 7 working days once dues are cleared or pay Rs 500/day delay compensation. Paying only the 5% minimum due forfeits the interest-free grace period and triggers 36%–42% p.a. finance charges on remaining balances. See /docs/rbi-credit-card-rules.pdf on the Home page.',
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
      'RBI entitles every individual to one free full credit report per calendar year from each bureau (CIBIL, Experian, Equifax, CRIF) and requires bureaus to fix disputed errors within 30 days (or pay Rs 100/day). If a bank, NBFC, or card issuer fails to resolve a complaint within 30 days, file free escalation at cms.rbi.org.in. Full handbook available at /docs/rbi-consumer-guidelines-handbook.pdf.',
  },
  {
    id: 'gold-loans',
    topic: 'Gold Loans, 75% LTV & CIBIL Building',
    keywords: [
      'gold',
      'gold loan',
      'ltv',
      'jewelry',
      'jewellery',
      'bullet',
      'overdraft',
      'muthoot',
      '22k',
      '24k',
      'low cibil',
      'build cibil',
    ],
    summary:
      'The Gold Loan section on /loans compares EMI, Bullet Repayment, and Overdraft Gold Loans across SBI, Bank of Baroda, Canara Bank, HDFC Bank, ICICI Bank, Axis Bank, Federal Bank, and Muthoot Finance using the RBI 75% Loan-to-Value (LTV) cap on 22K/24K gold. Because gold loans are secured by collateral, borrowers with low CIBIL scores often qualify and strengthen their CIBIL history through regular on-time monthly payments.',
  },
  {
    id: 'savings-accounts',
    topic: 'Savings Account Rates, Zero-Balance & Section 80TTA/80TTB',
    keywords: [
      'savings',
      'savings account',
      'savings rate',
      'zero balance',
      'zero-balance',
      'bsbda',
      'auto-sweep',
      '80tta',
      '80ttb',
      'tax',
      'post-tax',
      'liquid',
    ],
    summary:
      'On /fd-compare, CompareX compares liquid bank savings accounts alongside Fixed Deposits. Sample base rates span 2.70%-2.75% p.a. at large public banks like SBI and Bank of Baroda, 3.00%-3.50% at HDFC, ICICI, Kotak, YES, IndusInd, and IDFC FIRST, and 4.25% p.a. at RBL Bank (higher balance slabs can reach 7.00%-7.50% p.a., with +0.25% senior bonus at select private banks). Users can filter zero-balance options (Kotak 811, IDFC FIRST BSBDA, SBI, BoB, PNB) and view post-tax estimates factoring Section 80TTA (₹10,000/yr exemption for regular taxpayers) and Section 80TTB (₹50,000/yr exemption for senior citizens).',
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
  'zero balance',
  'zero-balance',
  'bsbda',
  'auto-sweep',
  '80tta',
  '80ttb',
  'tax',
  'post-tax',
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
  'savings account',
  'mortgage',
  'borrow',
  'borrowing',
  'lender',
  'lenders',
  'processing fee',
  'foreclosure',
  'prepayment',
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
  limit = 3,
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
        score += kw.includes(' ') ? 4 : 3;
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
