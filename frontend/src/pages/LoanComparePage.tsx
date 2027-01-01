import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { compareLoans, LoanOfferItem, LoanType } from '../api/loans';
import { AiFaqSection, FaqItem } from '../components/AiFaqSection';
import { CibilScoreGate } from '../components/CibilScoreGate';
import {
  CompareColumnItem,
  CompareDrawerModal,
  CompareSelectionBar,
} from '../components/comparisons/CompareDrawerModal';
import { SaveShareWidget } from '../components/comparisons/SaveShareWidget';
import { SiteFooter } from '../components/home/SiteFooter';
import {
  EmptyResultsIllustration,
  ErrorReconnectIllustration,
} from '../components/illustrations/FlowStateIllustrations';
import { BankBadge } from '../components/loans/BankBadge';
import { GoldLoanCibilModal } from '../components/loans/GoldLoanCibilModal';
import {
  GoldLoanSection,
  GoldLoanSnapshot,
} from '../components/loans/GoldLoanSection';
import { LoanBreakdownModal } from '../components/loans/LoanBreakdownModal';
import { LoanPrepaymentCard } from '../components/loans/LoanPrepaymentCard';
import { Navbar } from '../components/Navbar';
import { formatInr } from '../data/fdRates';
import {
  answerLoanComparisonQuestion,
  LOAN_QUICK_PROMPTS,
} from '../utils/faqAssistant';

interface LoanCategoryConfig {
  type: LoanType;
  label: string;
  image: string;
  imageAlt: string;
  defaultAmount: string;
  defaultYears: number;
  maxYears: number;
}

const LOAN_CATEGORIES: readonly LoanCategoryConfig[] = [
  {
    type: 'HOME',
    label: 'Home Loan',
    image: '/images/toolkit-loans.jpg',
    imageAlt: 'Miniature house model with keys',
    defaultAmount: '3000000',
    defaultYears: 15,
    maxYears: 30,
  },
  {
    type: 'CAR',
    label: 'Vehicle Loan',
    image: '/images/loan-vehicle.jpg',
    imageAlt: 'Blue miniature car model',
    defaultAmount: '800000',
    defaultYears: 5,
    maxYears: 7,
  },
  {
    type: 'PERSONAL',
    label: 'Personal Loan',
    image: '/images/loan-personal.jpg',
    imageAlt: 'Signing loan paperwork on desk',
    defaultAmount: '500000',
    defaultYears: 3,
    maxYears: 6,
  },
] as const;

function LoanCompareContent({ cibilScore }: { cibilScore: number }) {
  const location = useLocation();
  const [loanType, setLoanType] = useState<LoanType>('HOME');
  const [amountInput, setAmountInput] = useState('3000000');
  const [tenureYears, setTenureYears] = useState(15);
  const [offers, setOffers] = useState<LoanOfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedOffer, setSelectedOffer] = useState<LoanOfferItem | null>(
    null,
  );
  const [goldCibilModalOpen, setGoldCibilModalOpen] = useState(false);
  const [goldSnapshot, setGoldSnapshot] = useState<GoldLoanSnapshot | null>(
    null,
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  useEffect(() => {
    if (location.hash !== '#gold-loan-section') return;
    const timer = window.setTimeout(() => {
      document
        .getElementById('gold-loan-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  useEffect(() => {
    if (cibilScore >= 720) return;
    try {
      const key = 'comparex_gold_cibil_prompted';
      if (window.sessionStorage.getItem(key) !== '1') {
        window.sessionStorage.setItem(key, '1');
        setGoldCibilModalOpen(true);
      }
    } catch {
      // Ignore storage failures
    }
  }, [cibilScore]);

  const scrollToGoldLoans = () => {
    document
      .getElementById('gold-loan-section')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeCategory = useMemo(
    () =>
      LOAN_CATEGORIES.find((item) => item.type === loanType) ??
      LOAN_CATEGORIES[0],
    [loanType],
  );

  const principal = useMemo(() => {
    const parsed = Number(amountInput.replace(/\D/g, ''));
    return Number.isFinite(parsed) && parsed >= 10000 ? parsed : 0;
  }, [amountInput]);

  const handleCategorySelect = (category: LoanCategoryConfig) => {
    setLoanType(category.type);
    setAmountInput(category.defaultAmount);
    setTenureYears(category.defaultYears);
  };

  useEffect(() => {
    if (principal < 10000) {
      setOffers([]);
      setLoading(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await compareLoans({
          loanType,
          amount: principal,
          tenureMonths: tenureYears * 12,
          cibilScore,
        });
        if (active) {
          setOffers(data.offers);
        }
      } catch {
        if (active) {
          setOffers([]);
          setError('Unable to load loan offers right now.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loanType, principal, tenureYears, cibilScore, retryCount]);

  const bestOffer = offers[0] ?? null;
  const maxTotalCost = useMemo(() => {
    if (offers.length === 0) return 1;
    return Math.max(...offers.map((offer) => offer.totalCost), 1);
  }, [offers]);

  const toggleCompareOffer = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const selectedCompareItems: CompareColumnItem[] = useMemo(
    () =>
      compareIds
        .map((id) => offers.find((o) => o.id === id))
        .filter((o): o is LoanOfferItem => Boolean(o))
        .map((offer) => ({
          id: offer.id,
          name: offer.bankName,
          subtitle: `${activeCategory.label} · ${tenureYears} yrs`,
          badge: offer.cibilEligible ? 'CIBIL Eligible' : `Prefers ${offer.minCibilScore}+`,
          metrics: [
            { label: 'Interest Rate', value: `${offer.interestRate.toFixed(2)}% p.a.` },
            { label: 'Monthly EMI', value: `${formatInr(offer.emi)}/mo`, highlight: true },
            { label: 'Total Interest', value: formatInr(offer.totalInterest) },
            { label: 'Processing Fee', value: formatInr(offer.processingFee) },
            { label: 'Total Borrowing Cost', value: formatInr(offer.totalCost), highlight: true },
            {
              label: 'CIBIL Requirement',
              value: offer.cibilEligible
                ? `Eligible (${offer.minCibilScore}+)`
                : `Needs ${offer.minCibilScore}+`,
            },
          ],
        })),
    [compareIds, offers, activeCategory.label, tenureYears],
  );

  const loanFaqs: FaqItem[] = [
    {
      question: 'Why are offers ranked by total borrowing cost instead of only interest rate?',
      answer:
        'A lender with a slightly lower interest rate can still cost more overall if it charges a higher processing fee. Total borrowing cost adds principal, lifetime interest, and processing fee together.',
    },
    {
      question: 'How does my CIBIL score affect loan approval and rates?',
      answer:
        'Lenders set a minimum CIBIL score threshold for each loan product. Meeting or exceeding that requirement improves approval chances and access to lower interest slabs, while offers above your saved score are flagged in the table.',
    },
    {
      question: 'How does changing repayment tenure affect EMI vs total interest?',
      answer:
        'A longer tenure lowers your monthly EMI, making cash flow easier, but increases total interest paid over the life of the loan.',
    },
    {
      question: 'How does the 75% Gold Loan LTV limit work and can it help CIBIL?',
      answer:
        'RBI caps standard gold loans at 75% of pledged gold market value. Because gold serves as collateral, approvals are easier for low-CIBIL borrowers, and paying monthly Gold Loan EMIs regularly helps build stronger credit history.',
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
            Loans &amp; EMI
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-[2.15rem] dark:text-white">
            Compare total borrowing cost
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 sm:text-base dark:text-slate-400">
            See how interest rates and processing fees affect your EMI and
            lifetime borrowing cost.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={scrollToGoldLoans}
            className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-[#155eef] transition hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/50"
          >
            Gold Loan Rates &amp; 75% LTV ↓
          </button>
          <button
            type="button"
            onClick={() => setGoldCibilModalOpen(true)}
            className="rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
          >
            Build CIBIL via Gold Loan
          </button>
        </div>
      </div>

      {cibilScore < 720 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-blue-50/40 px-5 py-3.5 shadow-sm dark:border-emerald-500/30 dark:from-emerald-950/50 dark:via-slate-900 dark:to-blue-950/40">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              CIBIL Builder Tip · Score {cibilScore}
            </p>
            <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
              Many borrowers with lower CIBIL scores use a secured Gold Loan and
              pay EMIs regularly to build a stronger CIBIL record.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGoldCibilModalOpen(true)}
            className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            See How It Works
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
        <section
          aria-label="Loan details"
          className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm lg:sticky lg:top-24"
        >
          <h2 className="text-base font-bold text-slate-900">Loan details</h2>

          <div className="mt-5 space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-600">
                Loan category
              </p>
              <div className="mt-2.5 space-y-2.5">
                {LOAN_CATEGORIES.map((category) => {
                  const selected = category.type === loanType;
                  return (
                    <button
                      key={category.type}
                      type="button"
                      onClick={() => handleCategorySelect(category)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                        selected
                          ? 'border-[#155eef] bg-blue-50/30 ring-1 ring-[#155eef]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <img
                          src={category.image}
                          alt={category.imageAlt}
                          loading="lazy"
                          className="h-11 w-16 shrink-0 rounded-xl object-cover"
                        />
                        <span className="text-sm font-semibold text-slate-900">
                          {category.label}
                        </span>
                      </span>

                      {selected && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#155eef] text-white">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-3 w-3"
                          >
                            <polyline points="4 10.5 8 14.5 16 6.5" />
                          </svg>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="loan-amount"
                className="block text-xs font-semibold text-slate-600"
              >
                Loan amount
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-semibold text-slate-400">
                  ₹
                </span>
                <input
                  id="loan-amount"
                  type="text"
                  inputMode="numeric"
                  maxLength={9}
                  value={amountInput}
                  onChange={(e) =>
                    setAmountInput(e.target.value.replace(/\D/g, '').slice(0, 9))
                  }
                  placeholder="3000000"
                  className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-3.5 text-sm font-semibold tabular-nums text-slate-900 transition focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
                />
              </div>
              {principal === 0 && (
                <p className="mt-1.5 text-xs text-amber-600">
                  Enter at least ₹10,000 to compare loan EMIs.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="loan-tenure"
                  className="text-xs font-semibold text-slate-600"
                >
                  Repayment tenure
                </label>
                <span className="text-xs font-bold text-[#155eef]">
                  {tenureYears} {tenureYears === 1 ? 'year' : 'years'}
                </span>
              </div>
              <input
                id="loan-tenure"
                type="range"
                min={1}
                max={activeCategory.maxYears}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
              />
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span>1 year</span>
                <span>{activeCategory.maxYears} years</span>
              </div>
            </div>
          </div>
        </section>

        <div className="min-w-0 space-y-6">
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700"
            >
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-rose-200/70 bg-white p-0.5">
                  <ErrorReconnectIllustration className="h-full w-full" />
                </div>
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setRetryCount((prev) => prev + 1)}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="h-28 animate-pulse rounded-[20px] border border-slate-200 bg-white" />
              <div className="h-64 animate-pulse rounded-[20px] border border-slate-200 bg-white" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
                <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              </div>
            </div>
          ) : bestOffer ? (
            <>
              <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-emerald-200 bg-gradient-to-r from-emerald-50/60 via-white to-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
                <div className="flex items-center gap-4">
                  <BankBadge bankName={bestOffer.bankName} logoPath={bestOffer.bankLogoPath} size="lg" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                        Best Match
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-emerald-800 sm:text-sm">
                        {bestOffer.interestRate.toFixed(2)}% p.a. ·{' '}
                        {formatInr(bestOffer.emi)}/month
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                      {bestOffer.bankName}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOffer(bestOffer)}
                  className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#155eef] shadow-sm transition hover:border-blue-200 hover:bg-blue-50/40"
                >
                  View full breakdown
                </button>
              </div>

              <section
                aria-label="Total borrowing cost comparison"
                className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Total borrowing cost
                  </h2>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#155eef]">
                    Ranked by Lowest Total Borrowing Cost
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  {offers.map((offer, index) => {
                    const widthPercent = Math.max(
                      Math.round((offer.totalCost / maxTotalCost) * 100),
                      12,
                    );
                    const isBest = index === 0;
                    return (
                      <div
                        key={offer.id}
                        className="flex items-center gap-3 sm:gap-4"
                      >
                        <div className="flex w-32 shrink-0 items-center gap-2.5 sm:w-40">
                          <BankBadge bankName={offer.bankName} logoPath={offer.bankLogoPath} size="sm" />
                          <span
                            title={offer.bankName}
                            className="truncate text-xs font-medium text-slate-700 sm:text-sm"
                          >
                            {offer.bankName}
                          </span>
                        </div>

                        <div className="h-7 flex-1 overflow-hidden rounded-lg bg-slate-100">
                          <div
                            style={{ width: `${widthPercent}%` }}
                            className={`h-full rounded-lg transition-all duration-300 ${
                              isBest ? 'bg-[#059669]' : 'bg-[#155eef]'
                            }`}
                          />
                        </div>

                        <span className="w-24 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-700 sm:w-28 sm:text-sm">
                          {formatInr(offer.totalCost)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/80 p-5 shadow-sm">
                  <p className="text-xs font-semibold text-emerald-700">
                    Lowest estimated EMI
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-emerald-900 sm:text-[1.75rem]">
                    {formatInr(bestOffer.emi)}
                    <span className="text-sm font-semibold text-emerald-700">/mo</span>
                  </p>
                  <p className="mt-1 text-xs font-medium text-emerald-700">
                    with {bestOffer.bankName} ({bestOffer.interestRate.toFixed(2)}% p.a.)
                  </p>
                </div>

                <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 p-5 shadow-sm">
                  <p className="text-xs font-semibold text-[#155eef]">
                    Lowest total borrowing cost
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-[1.75rem]">
                    {formatInr(bestOffer.totalCost)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Interest {formatInr(bestOffer.totalInterest)} · Fee {formatInr(bestOffer.processingFee)}
                  </p>
                </div>
              </div>

              <section
                aria-label="Side-by-side results"
                className="overflow-hidden rounded-[20px] border border-slate-200/90 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-5">
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Side-by-side results
                  </h2>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Ranked by lowest total borrowing cost
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="px-6 py-3.5">Rank &amp; Bank</th>
                        <th className="px-4 py-3.5">Rate</th>
                        <th className="px-4 py-3.5">Processing Fee</th>
                        <th className="px-4 py-3.5">Monthly EMI</th>
                        <th className="px-4 py-3.5">Total Interest</th>
                        <th className="px-6 py-3.5 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {offers.map((offer, index) => {
                        const isSelectedCompare = compareIds.includes(offer.id);
                        return (
                        <tr
                          key={offer.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <span className="w-6 text-xs font-semibold text-slate-400">
                                #{index + 1}
                              </span>
                              <BankBadge bankName={offer.bankName} logoPath={offer.bankLogoPath} size="md" />
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {offer.bankName}
                                </p>
                                {!offer.cibilEligible && (
                                  <p className="text-[11px] font-medium text-amber-600">
                                    Prefers {offer.minCibilScore}+ CIBIL
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 font-semibold tabular-nums text-emerald-700">
                            {offer.interestRate.toFixed(2)}%
                          </td>
                          <td className="px-4 py-4 tabular-nums text-slate-600">
                            {formatInr(offer.processingFee)}
                          </td>
                          <td className="px-4 py-4 font-bold tabular-nums text-slate-900">
                            {formatInr(offer.emi)}/mo
                          </td>
                          <td className="px-4 py-4 tabular-nums text-slate-600">
                            {formatInr(offer.totalInterest)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                aria-pressed={isSelectedCompare}
                                onClick={() => toggleCompareOffer(offer.id)}
                                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                  isSelectedCompare
                                    ? 'border-[#155eef] bg-blue-50 text-[#155eef]'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {isSelectedCompare ? 'Selected' : '+ Compare'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedOffer(offer)}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#155eef] transition hover:bg-blue-50"
                              >
                                Breakdown
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              <SaveShareWidget
                tool="LOANS"
                defaultTitle={`${activeCategory.label} · ${formatInr(principal)} (${tenureYears} yrs)`}
                inputSummary={{
                  Category: activeCategory.label,
                  Principal: formatInr(principal),
                  Tenure: `${tenureYears} years`,
                  CibilScore: cibilScore,
                }}
                resultSummary={offers.slice(0, 6).map((o, idx) => ({
                  Rank: `#${idx + 1}`,
                  Bank: o.bankName,
                  Rate: `${o.interestRate.toFixed(2)}%`,
                  EMI: formatInr(o.emi),
                  TotalInterest: formatInr(o.totalInterest),
                  TotalCost: formatInr(o.totalCost),
                }))}
              />

              <LoanPrepaymentCard
                offers={offers}
                principal={principal}
                tenureYears={tenureYears}
              />
            </>
          ) : (
            <div className="rounded-[20px] border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              <div className="mx-auto mb-3 h-36 w-36">
                <EmptyResultsIllustration className="h-full w-full" />
              </div>
              No loan offers matched this amount and tenure. Try adjusting your
              loan amount or tenure slider.
            </div>
          )}
        </div>
      </div>

      <GoldLoanSection
        cibilScore={cibilScore}
        onOpenCibilModal={() => setGoldCibilModalOpen(true)}
        onSnapshotChange={setGoldSnapshot}
      />

      {goldSnapshot && goldSnapshot.offers.length > 0 && (
        <div className="mt-6">
          <SaveShareWidget
            tool="LOANS"
            defaultTitle={`Gold Loan (${goldSnapshot.purity}) · ${formatInr(goldSnapshot.principal)} (${goldSnapshot.tenureMonths}m)`}
            inputSummary={{
              Category: `Gold Loan (${goldSnapshot.purity})`,
              GoldWeight: `${goldSnapshot.goldGrams}g`,
              Principal: formatInr(goldSnapshot.principal),
              Tenure: `${goldSnapshot.tenureMonths} months`,
              SchemeFilter: goldSnapshot.schemeFilter,
              CibilScore: cibilScore,
            }}
            resultSummary={goldSnapshot.offers.slice(0, 6).map((offer) => ({
              Rank: `#${offer.rank}`,
              Bank: offer.bankName,
              Scheme: offer.schemeType,
              Rate: `${offer.interestRate.toFixed(2)}%`,
              Outflow: formatInr(offer.monthlyOutflow),
              TotalCost: formatInr(offer.totalCost),
            }))}
          />
        </div>
      )}

      <AiFaqSection
        title="CompareX FAQ Assistant"
        contextSummary={`Using your live ${activeCategory.label.toLowerCase()} comparison`}
        placeholder="Ask about EMIs, processing fees, or why a loan is ranked first..."
        faqs={loanFaqs}
        quickPrompts={LOAN_QUICK_PROMPTS}
        onAskQuestion={(question) =>
          answerLoanComparisonQuestion(question, {
            offers,
            loanLabel: activeCategory.label.toLowerCase(),
            principal,
            tenureYears,
            cibilScore,
          })
        }
      />

      <LoanBreakdownModal
        offer={selectedOffer}
        principal={principal}
        tenureYears={tenureYears}
        cibilScore={cibilScore}
        onClose={() => setSelectedOffer(null)}
      />

      <GoldLoanCibilModal
        open={goldCibilModalOpen}
        cibilScore={cibilScore}
        onClose={() => setGoldCibilModalOpen(false)}
        onCompareGoldLoans={() => {
          setGoldCibilModalOpen(false);
          scrollToGoldLoans();
        }}
      />

      <CompareSelectionBar
        selectedItems={selectedCompareItems}
        onClear={() => setCompareIds([])}
        onOpenCompare={() => setCompareModalOpen(true)}
      />

      <CompareDrawerModal
        open={compareModalOpen}
        title={`${activeCategory.label} Side-by-Side Compare`}
        items={selectedCompareItems}
        onRemoveItem={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onClose={() => setCompareModalOpen(false)}
      />

      <div className="mt-10">
        <SiteFooter disclaimer="Indicative loan, Gold LTV, and EMI figures are for comparison guidance only. Verify final sanction terms and fees with the lender." />
      </div>
    </main>
  );
}

export function LoanComparePage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />
      <CibilScoreGate toolName="Loans & EMI">
        {(cibilScore) => <LoanCompareContent cibilScore={cibilScore} />}
      </CibilScoreGate>
    </div>
  );
}
