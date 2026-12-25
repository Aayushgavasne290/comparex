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
      'emi',
      'home loan',
      'vehicle loan',
      'car loan',
      'personal loan',
      'processing fee',
      'borrowing cost',
      'tenure',
      'interest',
    ],
    summary:
      'The Loans & EMI tool (/loans) compares Home, Vehicle, and Personal loans. Monthly EMI uses P * r * (1+r)^n / ((1+r)^n - 1), and lenders are ranked by lowest Total Borrowing Cost (Principal + Total Interest + Processing Fee) rather than interest rate alone.',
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
      'card',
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
    ],
    summary:
      'The Credit Card Benefit Matcher (/cards) calculates annual rewards across Food, Fuel, Shopping, Travel, and Other monthly spends, subtracts the annual fee, and ranks cards by highest Estimated Net Annual Benefit. It also shows fee break-even monthly spend and an optimal Two-Card Combo for higher total rewards.',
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
      'CompareX uses HttpOnly JWT cookie authentication. New accounts verify both Email and Mobile 6-digit OTPs during registration (/register), and password resets also verify OTPs (/forgot-password). On /login, checking "Keep me logged in for 30 days" issues a persistent 30-day session cookie.',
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
      'male',
      'female',
      'admin',
      'dismiss',
    ],
    summary:
      'Active announcements appear as a dismissible top banner (remembered per announcement ID) and inside the Navbar notification bell (which tracks unread items per user ID). You can choose a Male, Female, or Other avatar from the Navbar dropdown, and ADMIN users can create, toggle, edit, or delete announcements on /admin.',
  },
  {
    id: 'rbi-guidelines',
    topic: 'RBI Consumer Rules, KFS & Grievance Redressal',
    keywords: [
      'rbi',
      'guideline',
      'guidelines',
      'regulation',
      'rule',
      'rules',
      'kfs',
      'key fact statement',
      'apr',
      'foreclosure',
      'prepayment',
      'closure',
      'ombudsman',
      'cms',
      'complaint',
      'minimum due',
      'pdf',
      'handbook',
      'download',
    ],
    summary:
      'Under RBI guidelines, banks and NBFCs must provide a standardized Key Fact Statement (KFS) showing the all-in Annual Percentage Rate (APR) and fees before loan sanction, charge zero foreclosure or prepayment penalty on floating-rate individual home loans, and close credit cards within 7 working days of request (or pay Rs 500/day penalty if delayed without pending dues). Paying only the credit card minimum due triggers high interest on the full revolving balance. Every individual gets one free full CIBIL/credit report per calendar year, unresolved complaints over 30 days can be escalated to the RBI Integrated Ombudsman at cms.rbi.org.in, and downloadable RBI summary PDFs are available in the RBI section on the Home page.',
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
