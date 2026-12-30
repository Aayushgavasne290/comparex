import { useMemo } from 'react';
import {
  CalculatedFdOffer,
  formatInr,
  INSTITUTION_TYPE_LABELS,
  InstitutionType,
} from '../../data/fdRates';
import { calculateSavingsOffers } from '../../data/savingsRates';
import { BankLogo } from './BankLogo';
import { Card } from '../ui/Card';

interface SavingsComparisonSectionProps {
  principal: number;
  durationMonths: number;
  typeFilter: InstitutionType | 'ALL';
  bestFdOffer: CalculatedFdOffer | null;
}

export function SavingsComparisonSection({
  principal,
  durationMonths,
  typeFilter,
  bestFdOffer,
}: SavingsComparisonSectionProps) {
  const savingsOffers = useMemo(
    () =>
      calculateSavingsOffers({
        principal,
        durationMonths,
        typeFilter,
        bestFdMaturity: bestFdOffer?.maturityAmount ?? null,
      }),
    [principal, durationMonths, typeFilter, bestFdOffer],
  );

  const topSavings = savingsOffers[0] ?? null;
  const maxSavingsRate = useMemo(() => {
    if (savingsOffers.length === 0) return 1;
    return Math.max(...savingsOffers.map((item) => item.bank.savingsRate), 1);
  }, [savingsOffers]);

  if (principal <= 0 || durationMonths <= 0) {
    return null;
  }

  const fdAdvantage =
    topSavings && bestFdOffer
      ? Math.max(0, bestFdOffer.maturityAmount - topSavings.endingBalance)
      : null;

  return (
    <section
      id="savings-comparison"
      aria-labelledby="savings-comparison-heading"
      className="space-y-5 scroll-mt-24"
    >
      <Card className="overflow-hidden border-slate-200/90 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0b4ef6]">
              Savings Accounts &amp; FD Comparison
            </p>
            <h2
              id="savings-comparison-heading"
              className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl"
            >
              Savings account interest rates across Indian banks
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Compare liquid bank savings rates (quarterly interest credit) with
              your top Fixed Deposit return for{' '}
              <span className="font-semibold text-slate-700">
                {formatInr(principal)}
              </span>{' '}
              over {durationMonths} month{durationMonths === 1 ? '' : 's'}.
            </p>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {savingsOffers.length} DICGC-Insured Banks
          </span>
        </div>

        {/* Side-by-side FD vs Best Savings summary */}
        {topSavings && bestFdOffer && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Top Savings Account
              </p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {topSavings.bank.shortName} ·{' '}
                <span className="text-[#0b4ef6]">
                  {topSavings.bank.savingsRate.toFixed(2)}% p.a.
                </span>
              </p>
              <p className="mt-1 text-xs tabular-nums text-slate-600">
                Balance: <span className="font-semibold">{formatInr(topSavings.endingBalance)}</span>{' '}
                (+{formatInr(topSavings.interestEarned)})
              </p>
            </div>

            <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0b4ef6]">
                Best Fixed Deposit
              </p>
              <p className="mt-1 truncate text-base font-bold text-slate-900">
                {bestFdOffer.institution.shortName} ·{' '}
                <span className="text-emerald-700">
                  {bestFdOffer.rate.toFixed(2)}% p.a.
                </span>
              </p>
              <p className="mt-1 text-xs tabular-nums text-slate-600">
                Maturity: <span className="font-semibold">{formatInr(bestFdOffer.maturityAmount)}</span>{' '}
                (+{formatInr(bestFdOffer.interestEarned)})
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                FD Advantage Over Savings
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-emerald-900">
                {fdAdvantage !== null ? `+${formatInr(fdAdvantage)}` : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800">
                Extra interest earned vs highest liquid savings account
              </p>
            </div>
          </div>
        )}

        {/* All Banks Savings Rate Table */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 pl-4 pr-3">Bank</th>
                <th className="px-3 py-3">Savings Rate</th>
                <th className="px-3 py-3">Est. Balance</th>
                <th className="px-3 py-3">Min Balance</th>
                <th className="px-3 py-3">Auto-Sweep FD</th>
                <th className="py-3 pl-3 pr-4 text-right">Official</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {savingsOffers.map((item) => {
                const barWidth = Math.max(
                  18,
                  Math.round((item.bank.savingsRate / maxSavingsRate) * 100),
                );
                return (
                  <tr
                    key={item.bank.id}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="py-3 pl-4 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-5 shrink-0 text-xs font-bold ${
                            item.rank === 1 ? 'text-[#0b4ef6]' : 'text-slate-400'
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
                          <p className="font-semibold text-slate-900">
                            {item.bank.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {INSTITUTION_TYPE_LABELS[item.bank.type]} ·{' '}
                            {item.bank.rateSlabNote}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3">
                      <div className="w-28 space-y-1">
                        <p className="font-bold tabular-nums text-[#0b4ef6]">
                          {item.bank.savingsRate.toFixed(2)}% p.a.
                        </p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0b4ef6] transition-all duration-500"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      <p className="font-semibold tabular-nums text-slate-900">
                        {formatInr(item.endingBalance)}
                      </p>
                      <p className="text-[11px] tabular-nums text-emerald-700">
                        +{formatInr(item.interestEarned)} interest
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-600">
                      {item.bank.minBalanceLabel}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.bank.autoSweepAvailable
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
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
                        className="font-semibold text-[#0b4ef6] hover:underline"
                      >
                        Rates ↗
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
