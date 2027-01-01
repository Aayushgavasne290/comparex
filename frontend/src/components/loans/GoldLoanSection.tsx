import { useEffect, useMemo, useState } from 'react';
import { formatInr } from '../../data/fdRates';
import {
  CalculatedGoldLoanOffer,
  calculateGoldLoanOffers,
  calculateMaxEligibleGoldLoan,
  calculateRequiredGoldGrams,
  GOLD_RATE_PER_GRAM_INR,
  GoldLoanSchemeType,
  GoldPurity,
  RBI_MAX_GOLD_LTV_PERCENT,
  summarizeGoldSchemesByType,
} from '../../data/goldLoans';
import { BankLogo } from '../fd/BankLogo';
import { Card } from '../ui/Card';
import { GoldLoanBreakdownModal } from './GoldLoanBreakdownModal';

export interface GoldLoanSnapshot {
  goldGrams: number;
  purity: GoldPurity;
  principal: number;
  tenureMonths: number;
  schemeFilter: GoldLoanSchemeType | 'ALL';
  offers: CalculatedGoldLoanOffer[];
}

interface GoldLoanSectionProps {
  cibilScore: number;
  onOpenCibilModal: () => void;
  onSnapshotChange?: (snapshot: GoldLoanSnapshot) => void;
}

const SCHEME_FILTERS: readonly {
  value: GoldLoanSchemeType | 'ALL';
  label: string;
}[] = [
  { value: 'ALL', label: 'All Schemes' },
  { value: 'EMI', label: 'EMI Monthly' },
  { value: 'BULLET', label: 'Bullet Maturity' },
  { value: 'OVERDRAFT', label: 'Overdraft Flexi' },
] as const;

const TENURE_OPTIONS = [6, 12, 24, 36] as const;
const GOLD_WEIGHT_PRESETS = ['10', '25', '50', '100'] as const;

const SCHEME_BADGE_CLASS: Record<GoldLoanSchemeType, string> = {
  EMI: 'bg-blue-50 text-[#155eef] dark:bg-blue-950/50 dark:text-blue-300',
  BULLET: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  OVERDRAFT:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
};

export function GoldLoanSection({
  cibilScore,
  onOpenCibilModal,
  onSnapshotChange,
}: GoldLoanSectionProps) {
  const [goldGramsInput, setGoldGramsInput] = useState('50');
  const [purity, setPurity] = useState<GoldPurity>('22K');
  const [loanAmountInput, setLoanAmountInput] = useState('250000');
  const [tenureMonths, setTenureMonths] = useState<number>(12);
  const [schemeFilter, setSchemeFilter] = useState<GoldLoanSchemeType | 'ALL'>(
    'ALL',
  );
  const [selectedOffer, setSelectedOffer] =
    useState<CalculatedGoldLoanOffer | null>(null);

  const goldGrams = Number(goldGramsInput.replace(/[^\d.]/g, '')) || 0;
  const goldEstimate = useMemo(
    () => calculateMaxEligibleGoldLoan(goldGrams, purity),
    [goldGrams, purity],
  );

  const principal = useMemo(() => {
    const parsed = Number(loanAmountInput.replace(/\D/g, ''));
    return Number.isFinite(parsed) && parsed >= 5000 ? parsed : 0;
  }, [loanAmountInput]);

  const requiredGrams = useMemo(
    () => calculateRequiredGoldGrams(principal, purity),
    [principal, purity],
  );
  const hasLtvShortfall = principal > 0 && principal > goldEstimate.maxLoan;
  const extraGramsNeeded = Math.max(
    0,
    Math.round((requiredGrams - goldGrams) * 10) / 10,
  );

  const schemeSummaries = useMemo(
    () => summarizeGoldSchemesByType(principal, tenureMonths),
    [principal, tenureMonths],
  );

  const offers = useMemo(
    () =>
      calculateGoldLoanOffers({
        principal,
        tenureMonths,
        schemeFilter,
      }),
    [principal, tenureMonths, schemeFilter],
  );

  useEffect(() => {
    onSnapshotChange?.({
      goldGrams,
      purity,
      principal,
      tenureMonths,
      schemeFilter,
      offers,
    });
  }, [
    goldGrams,
    purity,
    principal,
    tenureMonths,
    schemeFilter,
    offers,
    onSnapshotChange,
  ]);

  return (
    <section
      id="gold-loan-section"
      aria-labelledby="gold-loan-heading"
      className="mt-10 scroll-mt-24 space-y-5"
    >
      <Card className="cx-card-lift overflow-hidden p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
                Gold Loan &amp; Credit Builder
              </p>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                22K: {formatInr(GOLD_RATE_PER_GRAM_INR['22K'])}/g · 24K:{' '}
                {formatInr(GOLD_RATE_PER_GRAM_INR['24K'])}/g
              </span>
            </div>
            <h2
              id="gold-loan-heading"
              className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Gold Loan rates by bank &amp; repayment type
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Compare EMI, Bullet Repayment, and Overdraft gold loans (up to{' '}
              {RBI_MAX_GOLD_LTV_PERCENT}% RBI LTV cap). Secured approval also
              helps customers build a strong CIBIL track record.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCibilModal}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {cibilScore < 720
              ? `Low CIBIL (${cibilScore})? Boost via Gold Loan`
              : 'How Gold Loan Builds CIBIL'}
          </button>
        </div>

        {/* Gold Value / LTV + Loan Controls */}
        <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 lg:grid-cols-4 dark:border-slate-700 dark:bg-slate-800/60">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="gold-grams"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Gold Weight (grams)
              </label>
              <div className="flex gap-1">
                {(['22K', '24K'] as const).map((karat) => (
                  <button
                    key={karat}
                    type="button"
                    onClick={() => setPurity(karat)}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold transition ${
                      purity === karat
                        ? 'bg-[#155eef] text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                    }`}
                  >
                    {karat}
                  </button>
                ))}
              </div>
            </div>
            <input
              id="gold-grams"
              type="text"
              inputMode="decimal"
              value={goldGramsInput}
              onChange={(e) =>
                setGoldGramsInput(e.target.value.replace(/[^\d.]/g, '').slice(0, 6))
              }
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-[#155eef] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Max 75% LTV: {formatInr(goldEstimate.maxLoan)}</span>
              {goldEstimate.maxLoan >= 5000 && (
                <button
                  type="button"
                  onClick={() => setLoanAmountInput(String(goldEstimate.maxLoan))}
                  className="font-semibold text-[#155eef] hover:underline dark:text-blue-400"
                >
                  Apply
                </button>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {GOLD_WEIGHT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGoldGramsInput(preset)}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                    goldGramsInput === preset
                      ? 'bg-[#155eef] text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset}g
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="gold-loan-amount"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Gold Loan Amount
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-xs font-semibold text-slate-400">
                ₹
              </span>
              <input
                id="gold-loan-amount"
                type="text"
                inputMode="numeric"
                value={loanAmountInput}
                onChange={(e) =>
                  setLoanAmountInput(e.target.value.replace(/\D/g, '').slice(0, 8))
                }
                className="block w-full rounded-xl border border-slate-200 bg-white py-2 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 focus:border-[#155eef] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Gold value ({purity}): {formatInr(goldEstimate.marketValue)}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tenure</p>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {TENURE_OPTIONS.map((months) => (
                <button
                  key={months}
                  type="button"
                  onClick={() => setTenureMonths(months)}
                  className={`rounded-xl py-2 text-xs font-semibold transition ${
                    tenureMonths === months
                      ? 'bg-[#155eef] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {months}m
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Short tenures build quick credit record
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Repayment Type
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SCHEME_FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSchemeFilter(option.value)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    schemeFilter === option.value
                      ? 'bg-[#0f172a] text-white dark:bg-[#155eef]'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RBI 75% LTV Shortfall Alert */}
        {hasLtvShortfall && (
          <div
            role="status"
            className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200"
          >
            <div>
              <p className="font-bold">
                Exceeds RBI {RBI_MAX_GOLD_LTV_PERCENT}% LTV limit for{' '}
                {goldGrams}g {purity} gold
              </p>
              <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                {formatInr(principal)} requires at least{' '}
                <span className="font-semibold">{requiredGrams.toFixed(1)}g</span>{' '}
                (+{extraGramsNeeded.toFixed(1)}g more than entered), or cap your
                loan at {formatInr(goldEstimate.maxLoan)}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setGoldGramsInput(requiredGrams.toFixed(1))}
                className="rounded-lg bg-amber-900 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                Use {requiredGrams.toFixed(1)}g Gold
              </button>
              {goldEstimate.maxLoan >= 5000 && (
                <button
                  type="button"
                  onClick={() =>
                    setLoanAmountInput(String(goldEstimate.maxLoan))
                  }
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
                >
                  Cap at {formatInr(goldEstimate.maxLoan)}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scheme Type Quick Summary Strip */}
        {schemeSummaries.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {schemeSummaries.map((summary) => {
              const isSelected = schemeFilter === summary.schemeType;
              return (
                <button
                  key={summary.schemeType}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSchemeFilter((prev) =>
                      prev === summary.schemeType ? 'ALL' : summary.schemeType,
                    )
                  }
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#155eef] bg-blue-50/70 ring-1 ring-[#155eef] dark:border-blue-400 dark:bg-blue-950/35'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {summary.label}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        summary.extraCostVsCheapest === 0
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {summary.extraCostVsCheapest === 0
                        ? 'Cheapest'
                        : `+${formatInr(summary.extraCostVsCheapest)}`}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {summary.bestOffer.shortName} ·{' '}
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {summary.bestOffer.interestRate.toFixed(2)}%
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    Outflow: {formatInr(summary.bestOffer.monthlyOutflow)}/mo ·
                    Total {formatInr(summary.bestOffer.totalCost)}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Comparison Table */}
        <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          {offers.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Enter a Gold Loan amount between ₹5,000 and ₹50,00,000 to view
              eligible bank &amp; NBFC schemes.
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200 text-left dark:divide-slate-800">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                <tr>
                  <th className="py-3 pl-4 pr-3">Lender &amp; Scheme</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Rate p.a.</th>
                  <th className="px-3 py-3">Est. Outflow</th>
                  <th className="px-3 py-3">Total Interest + Fee</th>
                  <th className="px-3 py-3">CIBIL Advantage</th>
                  <th className="py-3 pl-3 pr-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                {offers.map((offer) => (
                  <tr
                    key={offer.id}
                    className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-3 pl-4 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-5 shrink-0 text-xs font-bold ${
                            offer.rank === 1
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          #{offer.rank}
                        </span>
                        <BankLogo
                          src={offer.logoPath}
                          name={offer.bankName}
                          size="sm"
                        />
                        <div className="min-w-[140px]">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {offer.bankName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {offer.schemeLabel}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          SCHEME_BADGE_CLASS[offer.schemeType]
                        }`}
                      >
                        {offer.schemeType}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {offer.interestRate.toFixed(2)}%
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatInr(offer.monthlyOutflow)}
                      <span className="text-xs font-normal text-slate-400 dark:text-slate-400">
                        {offer.schemeType === 'BULLET' ? '/mo avg' : '/mo'}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatInr(offer.totalInterest)}
                      </span>{' '}
                      + {formatInr(offer.processingFee)} fee
                    </td>

                    <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {offer.cibilNote}
                    </td>

                    <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right text-xs">
                      <div className="inline-flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOffer(offer)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Breakdown
                        </button>
                        <a
                          href={offer.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#155eef] hover:underline dark:text-blue-400"
                        >
                          Site ↗
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <GoldLoanBreakdownModal
        offer={selectedOffer}
        principal={principal}
        tenureMonths={tenureMonths}
        purity={purity}
        pledgedGrams={goldGrams}
        onClose={() => setSelectedOffer(null)}
      />
    </section>
  );
}
