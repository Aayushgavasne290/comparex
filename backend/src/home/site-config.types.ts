export const HOME_VERIFIED_TEXT_SETTING_KEY = 'home_last_verified_text';
export const SITE_CONTENT_SETTING_KEY = 'site_content_config';
export const SITE_VISIBILITY_SETTING_KEY = 'site_visibility_config';

export type CompareToolKey = 'FD' | 'LOANS' | 'CARDS' | 'AI_ASSISTANT';

export interface SiteFaqItem {
  question: string;
  answer: string;
}

export interface SiteContentConfig {
  heroHeading: string | null;
  heroSubtext: string | null;
  ratesUpdatedLabel: string | null;
  footerDisclaimer: string;
  faqs: SiteFaqItem[];
}

export interface ToolVisibilityConfig {
  enabled: boolean;
  message: string;
}

export interface SiteVisibilityConfig {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  tools: Record<CompareToolKey, ToolVisibilityConfig>;
}

export interface PublicSiteConfig {
  content: SiteContentConfig;
  visibility: SiteVisibilityConfig;
}

export const DEFAULT_SITE_FAQS: SiteFaqItem[] = [
  {
    question: 'How does CompareX calculate FD maturity amounts?',
    answer:
      'CompareX uses standard compound interest (with quarterly compounding for banks by default) across active bank slabs stored in the database.',
  },
  {
    question: 'How are Loan & EMI offers ranked?',
    answer:
      'Offers are ranked by total borrowing cost (total interest plus processing fees) and filtered by your CIBIL score and requested loan tenure.',
  },
  {
    question: 'How does the Credit Card matcher rank cards?',
    answer:
      'It multiplies your monthly spend by each category reward rate, enforces stored reward caps, subtracts the annual fee, and ranks by net annual benefit.',
  },
];

export const DEFAULT_SITE_CONFIG: PublicSiteConfig = {
  content: {
    heroHeading: null,
    heroSubtext:
      "Compare today's best financial products and make every rupee work harder for you.",
    ratesUpdatedLabel: null,
    footerDisclaimer:
      'Sample rates for comparison only. Verify final terms with the financial institution.',
    faqs: DEFAULT_SITE_FAQS,
  },
  visibility: {
    maintenanceMode: false,
    maintenanceMessage:
      'CompareX is undergoing scheduled maintenance. Please check back shortly.',
    tools: {
      FD: {
        enabled: true,
        message: 'Fixed Deposit comparison is temporarily unavailable.',
      },
      LOANS: {
        enabled: true,
        message: 'Loan & EMI comparison is temporarily unavailable.',
      },
      CARDS: {
        enabled: true,
        message: 'Credit Card matcher is temporarily unavailable.',
      },
      AI_ASSISTANT: {
        enabled: true,
        message: 'CompareX AI Assistant is temporarily unavailable.',
      },
    },
  },
};
