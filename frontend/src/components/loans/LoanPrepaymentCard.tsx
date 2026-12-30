import { useEffect, useMemo, useState } from 'react';
import { LoanOfferItem } from '../../api/loans';
import { formatInr } from '../../data/fdRates';
import { simulateLoanPrepaymentClient } from '../../utils/financeCalculators';

interface LoanPrepaymentCardProps {
  offers: LoanOfferItem[];
  principal: number;
  tenureYears: number;
}

const PRESET_EXTRAS = [0, 2000, 5000, 10000, 20000] as const;

export function LoanPrepaymentCard({
  offers,
  principal,
  tenureYears,
}: LoanPrepaymentCardProps) {
  const [selectedOfferId, setSelectedOfferId] = useState<string>('');
  const [extraMonthly, setExtraMonthly] = useState<number>(5000);

  useEffect(() => {
    if (offers.length > 0 && !offers.some((o) => o.id === selectedOfferId)) {
      setSelectedOfferId(offers[0].id);
    }
  }, [offers, selectedOfferId]);

  const activeOffer =
    offers.find((o) => o.id === selectedOfferId) ?? offers[0] ?? null;

  const tenureMonths = tenureYears * 12;

  const simulation = useMemo(() => {
    if (!activeOffer || principal <= 0 || tenureMonths <= 0) return null;
    return simulateLoanPrepaymentClient(
      principal,
      activeOffer.interestRate,
      tenureMonths,
      extraMonthly,
    );
  }, [activeOffer, principal, tenureMonths, extraMonthly]);

  if (!activeOffer || !simulation) return null;

  const schedule = simulation.yearlySchedule;
  const maxBalance = Math.max(principal, 1);

  return (
    <section
      aria-label="Prepayment simulator and amortization chart"
      className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#155eef]">
            Prepayment Simulator &amp; Amortization
          </p>
          <h2 className="mt-0.5 text-base font-bold text-slate-900 sm:text-lg dark:text-white">
            Pay extra every month to cut interest &amp; tenure
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="prepay-lender-select"
            className="text-xs font-medium text-slate-500"
          >
            Lender:
          </label>
          <select
            id="prepay-lender-select"
            value={activeOffer.id}
            onChange={(e) => setSelectedOfferId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#155eef] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {offers.map((offer) => (
              <option key={offer.id} value={offer.id}>
                {offer.bankName} ({offer.interestRate.toFixed(2)}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Extra monthly slider */}
      <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="prepay-extra-slider"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Extra monthly prepayment
          </label>
          <span className="text-base font-bold tabular-nums text-[#155eef]">
            Pay {formatInr(extraMonthly)} extra / month
          </span>
        </div>

        <input
          id="prepay-extra-slider"
          type="range"
          min={0}
          max={50000}
          step={500}
          value={extraMonthly}
          onChange={(e) => setExtraMonthly(Number(e.target.value))}
          className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {PRESET_EXTRAS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setExtraMonthly(preset)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                extraMonthly === preset
                  ? 'border-[#155eef] bg-[#155eef] text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {preset === 0 ? 'No extra' : `+${formatInr(preset)}/mo`}
            </button>
          ))}
        </div>
      </div>

      {/* KPI impact strip */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            Interest saved
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-800 dark:text-emerald-200">
            {formatInr(simulation.interestSaved)}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 p-4 dark:border-blue-900 dark:bg-blue-950/40">
          <p className="text-xs font-medium text-[#155eef] dark:text-blue-300">
            Tenure reduced
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {simulation.monthsSaved} months cut
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Closes in {(simulation.newMonths / 12).toFixed(1)} yrs vs{' '}
            {tenureYears} yrs
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <p className="text-xs font-medium text-slate-500">
            Total interest (with prepay)
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatInr(simulation.newTotalInterest)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Base: {formatInr(simulation.baseTotalInterest)}
          </p>
        </div>
      </div>

      {/* SVG Amortization & Remaining Balance Chart */}
      {schedule.length > 0 && (
        <div className="mt-5 rounded-2xl border border-slate-200/80 p-4 dark:border-slate-700">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Year-by-year remaining balance
            </h3>
            <div className="flex items-center gap-4 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                Regular schedule
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                With +{formatInr(extraMonthly)}/mo
              </span>
            </div>
          </div>

          <AmortizationSvgChart
            schedule={schedule}
            principal={maxBalance}
          />
        </div>
      )}
    </section>
  );
}

function AmortizationSvgChart({
  schedule,
  principal,
}: {
  schedule: ReturnType<typeof simulateLoanPrepaymentClient>['yearlySchedule'];
  principal: number;
}) {
  const width = 640;
  const height = 190;
  const padL = 16;
  const padR = 16;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const pointsCount = schedule.length;
  const stepX = pointsCount > 0 ? plotW / pointsCount : plotW;

  const buildPath = (key: 'endingBalanceBase' | 'endingBalancePrepay') => {
    const start = `${padL},${padT}`;
    const rest = schedule
      .map((pt, idx) => {
        const x = padL + (idx + 1) * stepX;
        const y = padT + plotH * (1 - pt[key] / principal);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return `M ${start} L ${rest}`;
  };

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Amortization remaining loan balance comparison chart"
        className="h-44 w-full min-w-[420px]"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padT + plotH * ratio;
          return (
            <line
              key={ratio}
              x1={padL}
              x2={width - padR}
              y1={y}
              y2={y}
              stroke="#e2e8f0"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        {/* Yearly principal paid subtle bars */}
        {schedule.map((pt, idx) => {
          const barW = Math.max(4, stepX * 0.45);
          const x = padL + idx * stepX + (stepX - barW) / 2;
          const totalYr = pt.principalPaid + pt.interestPaid;
          const maxYr = Math.max(
            ...schedule.map((s) => s.principalPaid + s.interestPaid),
            1,
          );
          const barH = Math.min(plotH * 0.55, (totalYr / maxYr) * (plotH * 0.5));
          const y = padT + plotH - barH;
          return (
            <rect
              key={pt.year}
              x={x}
              y={y}
              width={barW}
              height={Math.max(2, barH)}
              rx={2}
              fill="#dbeafe"
              opacity={0.75}
            />
          );
        })}

        <path
          d={buildPath('endingBalanceBase')}
          fill="none"
          stroke="#94a3b8"
          strokeDasharray="5 4"
          strokeWidth="2.4"
        />
        <path
          d={buildPath('endingBalancePrepay')}
          fill="none"
          stroke="#10b981"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* X axis year labels */}
        {schedule
          .filter(
            (_, idx) =>
              idx === 0 ||
              idx === pointsCount - 1 ||
              pointsCount <= 8 ||
              idx % Math.ceil(pointsCount / 6) === 0,
          )
          .map((pt) => {
            const idx = schedule.indexOf(pt);
            const x = padL + (idx + 1) * stepX;
            return (
              <text
                key={pt.year}
                x={Math.min(x, width - 22)}
                y={height - 6}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
              >
                Yr {pt.year}
              </text>
            );
          })}
      </svg>
    </div>
  );
}
