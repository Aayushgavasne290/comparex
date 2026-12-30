import { useMemo, useState } from 'react';
import {
  BankFdInstitution,
  CustomerCategory,
  formatInr,
} from '../../data/fdRates';
import { calculateFdLadderPlan } from '../../utils/financeCalculators';
import { Card } from '../ui/Card';
import { BankLogo } from './BankLogo';

interface FdLadderSectionProps {
  principal: number;
  institutions: BankFdInstitution[];
  category: CustomerCategory;
}

export function FdLadderSection({
  principal,
  institutions,
  category,
}: FdLadderSectionProps) {
  const [rungCount, setRungCount] = useState<3 | 4 | 5>(3);

  const ladder = useMemo(
    () =>
      calculateFdLadderPlan({
        totalPrincipal: principal,
        rungCount,
        institutions,
        category,
      }),
    [principal, rungCount, institutions, category],
  );

  if (principal <= 0 || institutions.length === 0) {
    return null;
  }

  return (
    <Card className="overflow-hidden p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#155eef]">
            FD Ladder Planner
          </p>
          <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
            Stagger maturities for yearly liquidity + yield
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Splits {formatInr(principal)} equally across {rungCount} sequential
            tenures, automatically selecting the top active rate per rung.
          </p>
        </div>

        <div
          role="group"
          aria-label="FD ladder rungs"
          className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800"
        >
          {([3, 4, 5] as const).map((count) => {
            const active = rungCount === count;
            return (
              <button
                key={count}
                type="button"
                aria-pressed={active}
                onClick={() => setRungCount(count)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-[#155eef] shadow-sm dark:bg-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {count} Rungs
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
          <p className="text-[11px] font-medium text-slate-500">Blended Rate</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-[#155eef]">
            {ladder.blendedYieldPercent.toFixed(2)}% p.a.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
          <p className="text-[11px] font-medium text-slate-500">
            Total Ladder Interest
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            +{formatInr(ladder.totalInterest)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
          <p className="text-[11px] font-medium text-slate-500">
            Combined Maturity
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {formatInr(ladder.totalMaturity)}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        {ladder.rungs.map((rung) => (
          <div
            key={rung.rungNumber}
            className="flex flex-col gap-2.5 rounded-xl border border-slate-200/80 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-900/70"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-[#155eef]">
                Y{rung.rungNumber}
              </span>
              <BankLogo
                src={rung.logoPath}
                name={rung.institutionName}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {rung.tenureLabel} maturity · {rung.institutionName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {rung.rate.toFixed(2)}% p.a. · Deposit{' '}
                  <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    {formatInr(rung.allocatedPrincipal)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums sm:justify-end">
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {formatInr(rung.maturityAmount)}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  rung.isDicgcCovered
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {rung.isDicgcCovered ? 'DICGC Bank' : 'NBFC'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
