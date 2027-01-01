import { useMemo, useState } from 'react';
import {
  CalculatedFdOffer,
  CustomerCategory,
  formatInr,
  INSTITUTION_TYPE_LABELS,
  InstitutionType,
} from '../../data/fdRates';
import {
  calculateSavingsOffers,
  SECTION_80TTA_LIMIT,
  SECTION_80TTB_LIMIT,
} from '../../data/savingsRates';
import { BankLogo } from './BankLogo';
import { Card } from '../ui/Card';

interface SavingsComparisonSectionProps {
  principal: number;
  durationMonths: number;
  typeFilter: InstitutionType | 'ALL';
  bestFdOffer: CalculatedFdOffer | null;
  category?: CustomerCategory;
  taxSlabPercent?: number;
}

export function SavingsComparisonSection({
  principal,
  durationMonths,
  typeFilter,
  bestFdOffer,
  category = 'REGULAR',
  taxSlabPercent = 0,
}: SavingsComparisonSectionProps) {
  const [zeroBalanceOnly, setZeroBalanceOnly] = useState(false);

  const savingsOffers = useMemo(
    () =>
      calculateSavingsOffers({
        principal,
        durationMonths,
        typeFilter,
        bestFdMaturity: bestFdOffer?.maturityAmount ?? null,
        category,
        taxSlabPercent,
        zeroBalanceOnly,
      }),
    [
      principal,
      durationMonths,
      typeFilter,
      bestFdOffer,
      category,
      taxSlabPercent,
      zeroBalanceOnly,
    ],
  );

  const topSavings = savingsOffers[0] ?? null;
  const maxSavingsRate = useMemo(() => {
    if (savingsOffers.length === 0) return 1;
    return Math.max(...savingsOffers.map((item) => item.effectiveRate), 1);
  }, [savingsOffers]);

  if (principal <= 0 || durationMonths <= 0) {
    return null;
  }

  const fdAdvantage =
    topSavings && bestFdOffer
      ? Math.max(0, bestFdOffer.maturityAmount - topSavings.endingBalance)
      : null;

  const exemptionLimit =
    category === 'SENIOR' ? SECTION_80TTB_LIMIT : SECTION_80TTA_LIMIT;
  const exemptionLabel = category === 'SENIOR' ? '80TTB' : '80TTA';
  const hasTaxAdjustment = taxSlabPercent > 0;

  return (
    <section
      id="savings-comparison"
      aria-labelledby="savings-comparison-heading"
      className="space-y-5 scroll-mt-24"
    >
      <Card className="overflow-hidden border-slate-200/90 p-5 sm:p-6 dark:border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0b4ef6]">
              Savings Accounts &amp; FD Comparison
            </p>
            <h2
              id="savings-comparison-heading"
              className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl dark:text-white"
            >
              Savings account interest rates across Indian banks
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Compare liquid bank savings rates (quarterly interest credit) with
              your top Fixed Deposit return for{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {formatInr(principal)}
              </span>{' '}
              over {durationMonths} month{durationMonths === 1 ? '' : 's'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={zeroBalanceOnly}
              onClick={() => setZeroBalanceOnly((prev) => !prev)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                zeroBalanceOnly
                  ? 'border-[#0b4ef6] bg-[#0b4ef6] text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {zeroBalanceOnly ? '✓ Zero-Balance Only' : 'Zero-Balance Only'}
            </button>
            {hasTaxAdjustment && (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0b4ef6] dark:bg-blue-950/50 dark:text-blue-300">
                Sec {exemptionLabel}: ₹{(exemptionLimit / 1000).toFixed(0)}k exempt
              </span>
            )}
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              {savingsOffers.length} DICGC-Insured Banks
            </span>
          </div>
        </div>

        {/* Side-by-side FD vs Best Savings summary */}
        {topSavings && bestFdOffer && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Top Savings Account
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {topSavings.bank.shortName} ·{' '}
                <span className="text-[#0b4ef6] dark:text-blue-400">
                  {topSavings.effectiveRate.toFixed(2)}% p.a.
                </span>
              </p>
              <p className="mt-1 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                Balance: <span className="font-semibold">{formatInr(topSavings.endingBalance)}</span>{' '}
                (+{formatInr(topSavings.interestEarned)})
              </p>
              {hasTaxAdjustment && (
                <p className="mt-0.5 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  Post-tax ({exemptionLabel}):{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {formatInr(topSavings.postTaxBalance)}
                  </span>{' '}
                  (+{formatInr(topSavings.postTaxInterest)})
                </p>
              )}
            </div>

            <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4 dark:border-blue-500/30 dark:bg-blue-950/30">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0b4ef6] dark:text-blue-400">
                Best Fixed Deposit
              </p>
              <p className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
                {bestFdOffer.institution.shortName} ·{' '}
                <span className="text-emerald-700 dark:text-emerald-400">
                  {bestFdOffer.rate.toFixed(2)}% p.a.
                </span>
              </p>
              <p className="mt-1 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                Maturity: <span className="font-semibold">{formatInr(bestFdOffer.maturityAmount)}</span>{' '}
                (+{formatInr(bestFdOffer.interestEarned)})
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/30">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                FD Advantage Over Savings
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-emerald-900 dark:text-emerald-200">
                {fdAdvantage !== null ? `+${formatInr(fdAdvantage)}` : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                Extra interest earned vs highest liquid savings account
              </p>
            </div>
          </div>
        )}

        {/* All Banks Savings Rate Table */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          {savingsOffers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No savings accounts match the current institution &amp; zero-balance filters.
              </p>
              {zeroBalanceOnly && (
                <button
                  type="button"
                  onClick={() => setZeroBalanceOnly(false)}
                  className="rounded-lg bg-[#0b4ef6] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                >
                  Show all savings accounts
                </button>
              )}
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200 text-left dark:divide-slate-800">
              <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                <tr>
                  <th className="py-3 pl-4 pr-3">Bank</th>
                  <th className="px-3 py-3">Savings Rate</th>
                  <th className="px-3 py-3">Est. Balance</th>
                  <th className="px-3 py-3">Min Balance</th>
                  <th className="px-3 py-3">Auto-Sweep FD</th>
                  <th className="py-3 pl-3 pr-4 text-right">Official</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                {savingsOffers.map((item) => {
                  const barWidth = Math.max(
                    18,
                    Math.round((item.effectiveRate / maxSavingsRate) * 100),
                  );
                  return (
                    <tr
                      key={item.bank.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-5 shrink-0 text-xs font-bold ${
                              item.rank === 1
                                ? 'text-[#0b4ef6] dark:text-blue-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            #{item.rank}
                          </span>
                          <BankLogo
                            src={item.bank.logoPath}
                            name={item.bank.name}
                            size="sm"
                          />
                          <div className="min-w-[140px] sm:min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {item.bank.name}
                              </p>
                              {item.bank.zeroBalanceAvailable && (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  Zero-bal
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 dark:text-slate-400">
                              {INSTITUTION_TYPE_LABELS[item.bank.type]} ·{' '}
                              {item.bank.rateSlabNote}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <div className="w-28 space-y-1">
                          <p className="font-bold tabular-nums text-[#0b4ef6] dark:text-blue-400">
                            {item.effectiveRate.toFixed(2)}% p.a.
                          </p>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-[#0b4ef6] transition-all duration-500"
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                          {category === 'SENIOR' &&
                            item.bank.seniorSavingsBonus > 0 && (
                              <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                +{item.bank.seniorSavingsBonus.toFixed(2)}% senior
                              </p>
                            )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        <p className="font-semibold tabular-nums text-slate-900 dark:text-white">
                          {formatInr(item.endingBalance)}
                        </p>
                        <p className="text-[11px] tabular-nums text-emerald-700 dark:text-emerald-400">
                          +{formatInr(item.interestEarned)} interest
                        </p>
                        {hasTaxAdjustment && (
                          <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            Post-tax ({exemptionLabel}):{' '}
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {formatInr(item.postTaxBalance)}
                            </span>
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {item.bank.minBalanceLabel}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            item.bank.autoSweepAvailable
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {item.bank.autoSweepAvailable ? 'Available' : 'Standard'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right text-xs">
                        <a
                          href={item.bank.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#0b4ef6] hover:underline dark:text-blue-400"
                        >
                          Rates ↗
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </section>
  );
}
