import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatInr } from '../../data/fdRates';
import {
  calculateMaxEligibleGoldLoan,
  GOLD_RATE_PER_GRAM_INR,
  GoldPurity,
  RBI_MAX_GOLD_LTV_PERCENT,
} from '../../data/goldLoans';
import {
  calculateQuickFdMaturity,
  calculateQuickLoanEmi,
} from '../../utils/financeCalculators';
import { CountUpNumber } from '../ui/CountUpNumber';

type CalcTab = 'FD' | 'EMI' | 'GOLD';

export function QuickCalculatorsSection() {
  const [tab, setTab] = useState<CalcTab>('FD');

  // Quick FD state
  const [fdPrincipal, setFdPrincipal] = useState(200000);
  const [fdRate, setFdRate] = useState(7.5);
  const [fdMonths, setFdMonths] = useState(24);

  // Quick EMI state
  const [loanPrincipal, setLoanPrincipal] = useState(1500000);
  const [loanRate, setLoanRate] = useState(8.75);
  const [loanYears, setLoanYears] = useState(10);

  // Quick Gold LTV state
  const [goldGrams, setGoldGrams] = useState(40);
  const [goldPurity, setGoldPurity] = useState<GoldPurity>('22K');

  const fdMaturity = useMemo(
    () => calculateQuickFdMaturity(fdPrincipal, fdRate, fdMonths, 4),
    [fdPrincipal, fdRate, fdMonths],
  );
  const fdInterest = Math.max(0, fdMaturity - fdPrincipal);

  const loanStats = useMemo(
    () => calculateQuickLoanEmi(loanPrincipal, loanRate, loanYears),
    [loanPrincipal, loanRate, loanYears],
  );

  const goldStats = useMemo(
    () => calculateMaxEligibleGoldLoan(goldGrams, goldPurity),
    [goldGrams, goldPurity],
  );

  const interestSharePct =
    loanStats.totalPayment > 0
      ? Math.round((loanStats.totalInterest / loanStats.totalPayment) * 100)
      : 0;

  return (
    <section
      aria-labelledby="quick-calc-heading"
      className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
            Instant Preview
          </p>
          <h2
            id="quick-calc-heading"
            className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Quick FD, EMI &amp; Gold LTV Calculator
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Run quick numbers right from home, then open full bank comparisons.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Calculator type"
          className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'FD'}
            onClick={() => setTab('FD')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              tab === 'FD'
                ? 'bg-white text-[#155eef] shadow-sm dark:bg-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Quick FD
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'EMI'}
            onClick={() => setTab('EMI')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              tab === 'EMI'
                ? 'bg-white text-[#155eef] shadow-sm dark:bg-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Quick EMI
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'GOLD'}
            onClick={() => setTab('GOLD')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              tab === 'GOLD'
                ? 'bg-white text-[#155eef] shadow-sm dark:bg-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Gold LTV
          </button>
        </div>
      </div>

      {tab === 'FD' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="home-fd-amount"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Deposit Amount
                </label>
                <span className="font-bold tabular-nums text-[#155eef]">
                  {formatInr(fdPrincipal)}
                </span>
              </div>
              <input
                id="home-fd-amount"
                type="range"
                min={10000}
                max={2500000}
                step={10000}
                value={fdPrincipal}
                onChange={(e) => setFdPrincipal(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs">
                  <label
                    htmlFor="home-fd-rate"
                    className="font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Interest Rate
                  </label>
                  <span className="font-bold tabular-nums text-emerald-700">
                    {fdRate.toFixed(2)}% p.a.
                  </span>
                </div>
                <input
                  id="home-fd-rate"
                  type="range"
                  min={3}
                  max={10}
                  step={0.25}
                  value={fdRate}
                  onChange={(e) => setFdRate(Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label
                    htmlFor="home-fd-tenure"
                    className="font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Tenure
                  </label>
                  <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200">
                    {fdMonths} months
                  </span>
                </div>
                <input
                  id="home-fd-tenure"
                  type="range"
                  min={6}
                  max={60}
                  step={6}
                  value={fdMonths}
                  onChange={(e) => setFdMonths(Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-5 dark:border-emerald-900 dark:bg-emerald-950/40">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Estimated FD Maturity (Quarterly Compounded)
              </p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                <CountUpNumber value={fdMaturity} formatter={formatInr} />
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                Interest earned: +{formatInr(fdInterest)}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-emerald-200/70 pt-3.5 dark:border-emerald-900">
              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                Want real bank &amp; DICGC split?
              </span>
              <Link
                to="/fd-compare"
                className="rounded-xl bg-[#059669] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                Compare All FDs &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {tab === 'EMI' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="home-loan-amount"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Loan Amount
                </label>
                <span className="font-bold tabular-nums text-[#155eef]">
                  {formatInr(loanPrincipal)}
                </span>
              </div>
              <input
                id="home-loan-amount"
                type="range"
                min={100000}
                max={7500000}
                step={50000}
                value={loanPrincipal}
                onChange={(e) => setLoanPrincipal(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs">
                  <label
                    htmlFor="home-loan-rate"
                    className="font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Interest Rate
                  </label>
                  <span className="font-bold tabular-nums text-emerald-700">
                    {loanRate.toFixed(2)}% p.a.
                  </span>
                </div>
                <input
                  id="home-loan-rate"
                  type="range"
                  min={6.5}
                  max={18}
                  step={0.25}
                  value={loanRate}
                  onChange={(e) => setLoanRate(Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label
                    htmlFor="home-loan-tenure"
                    className="font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Repayment Tenure
                  </label>
                  <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200">
                    {loanYears} {loanYears === 1 ? 'year' : 'years'}
                  </span>
                </div>
                <input
                  id="home-loan-tenure"
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={loanYears}
                  onChange={(e) => setLoanYears(Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-blue-200/80 bg-blue-50/70 p-5 dark:border-blue-900 dark:bg-blue-950/40">
            <div>
              <p className="text-xs font-semibold text-[#155eef] dark:text-blue-300">
                Estimated Monthly EMI
              </p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                <CountUpNumber value={loanStats.emi} formatter={formatInr} />
                <span className="text-sm font-medium text-slate-500">/mo</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  Interest:{' '}
                  <strong className="tabular-nums text-slate-900 dark:text-white">
                    {formatInr(loanStats.totalInterest)}
                  </strong>
                </span>
                <span>
                  Total:{' '}
                  <strong className="tabular-nums text-slate-900 dark:text-white">
                    {formatInr(loanStats.totalPayment)}
                  </strong>
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  style={{ width: `${Math.max(4, 100 - interestSharePct)}%` }}
                  className="h-full bg-[#155eef] transition-all duration-300"
                />
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                {100 - interestSharePct}% principal · {interestSharePct}% interest
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-blue-200/70 pt-3.5 dark:border-blue-900">
              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                Simulate prepayments &amp; bank fees
              </span>
              <Link
                to="/loans"
                className="rounded-xl bg-[#155eef] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
              >
                Compare Loans &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {tab === 'GOLD' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="home-gold-grams"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Gold Weight
                </label>
                <span className="font-bold tabular-nums text-[#155eef]">
                  {goldGrams} grams ({goldPurity})
                </span>
              </div>
              <input
                id="home-gold-grams"
                type="range"
                min={5}
                max={200}
                step={5}
                value={goldGrams}
                onChange={(e) => setGoldGrams(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Gold Purity ({RBI_MAX_GOLD_LTV_PERCENT}% RBI LTV)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Reference rate: {formatInr(GOLD_RATE_PER_GRAM_INR[goldPurity])}/g
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                {(['22K', '24K'] as const).map((karat) => (
                  <button
                    key={karat}
                    type="button"
                    aria-pressed={goldPurity === karat}
                    onClick={() => setGoldPurity(karat)}
                    className={`rounded-lg px-3.5 py-1 text-xs font-semibold transition ${
                      goldPurity === karat
                        ? 'bg-white text-[#155eef] shadow-sm dark:bg-slate-900'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {karat} Gold
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 dark:border-amber-900 dark:bg-amber-950/35">
            <div>
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Max Eligible Gold Loan ({RBI_MAX_GOLD_LTV_PERCENT}% RBI LTV)
              </p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                <CountUpNumber value={goldStats.maxLoan} formatter={formatInr} />
              </p>
              <p className="mt-1 text-xs font-medium text-amber-900 dark:text-amber-200">
                Estimated gold value: {formatInr(goldStats.marketValue)}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-amber-200/70 pt-3.5 dark:border-amber-900">
              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                Rates from 8.85% p.a. · Builds CIBIL
              </span>
              <Link
                to="/loans#gold-loan-section"
                className="rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
              >
                Compare Gold Loans &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
