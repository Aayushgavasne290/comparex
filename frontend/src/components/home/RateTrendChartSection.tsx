import { useEffect, useState } from 'react';

interface RateTrendPoint {
  month: string;
  fdBest: number;
  homeLoanAvg: number;
  repoRate: number;
}

const SAMPLE_RATE_TREND: readonly RateTrendPoint[] = [
  { month: 'Jan', fdBest: 7.45, homeLoanAvg: 8.75, repoRate: 6.5 },
  { month: 'Mar', fdBest: 7.6, homeLoanAvg: 8.65, repoRate: 6.5 },
  { month: 'May', fdBest: 7.7, homeLoanAvg: 8.6, repoRate: 6.5 },
  { month: 'Jul', fdBest: 7.8, homeLoanAvg: 8.5, repoRate: 6.5 },
  { month: 'Sep', fdBest: 7.75, homeLoanAvg: 8.4, repoRate: 6.25 },
  { month: 'Nov', fdBest: 7.65, homeLoanAvg: 8.25, repoRate: 6.25 },
  { month: 'Dec', fdBest: 7.75, homeLoanAvg: 8.15, repoRate: 6.0 },
] as const;

export function RateTrendChartSection() {
  const [drawn, setDrawn] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number>(SAMPLE_RATE_TREND.length - 1);

  useEffect(() => {
    const timer = window.setTimeout(() => setDrawn(true), 80);
    return () => window.clearTimeout(timer);
  }, []);

  const width = 640;
  const height = 210;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const minY = 5.5;
  const maxY = 9.2;

  const getX = (idx: number) =>
    padL + (idx / Math.max(SAMPLE_RATE_TREND.length - 1, 1)) * plotW;
  const getY = (val: number) =>
    padT + plotH * (1 - (val - minY) / (maxY - minY));

  const buildPolyline = (key: 'fdBest' | 'homeLoanAvg' | 'repoRate') =>
    SAMPLE_RATE_TREND.map(
      (pt, idx) => `${getX(idx).toFixed(1)},${getY(pt[key]).toFixed(1)}`,
    ).join(' ');

  const activePoint = SAMPLE_RATE_TREND[activeIdx];

  return (
    <section
      aria-labelledby="rate-trend-heading"
      className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              Sample data
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Illustrative 12-month benchmark movement
            </span>
          </div>
          <h2
            id="rate-trend-heading"
            className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Deposit &amp; Loan Rate Trends
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Top FD Rate ({activePoint.fdBest.toFixed(2)}%)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#155eef] dark:text-blue-400">
            <span className="h-2.5 w-2.5 rounded-full bg-[#155eef]" />
            Home Loan ({activePoint.homeLoanAvg.toFixed(2)}%)
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
            Benchmark ({activePoint.repoRate.toFixed(2)}%)
          </span>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Sample data animated rate trend chart showing FD, Home Loan, and Benchmark rate trends"
          className="h-52 w-full min-w-[440px]"
        >
          {[6, 7, 8, 9].map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="#94a3b8"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          <polyline
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="4 4"
            points={buildPolyline('repoRate')}
            className="transition-opacity duration-700"
            style={{ opacity: drawn ? 0.9 : 0 }}
          />

          <polyline
            fill="none"
            stroke="#155eef"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={drawn ? 0 : 1}
            points={buildPolyline('homeLoanAvg')}
            style={{ transition: 'stroke-dashoffset 0.9s ease-out' }}
          />

          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={drawn ? 0 : 1}
            points={buildPolyline('fdBest')}
            style={{ transition: 'stroke-dashoffset 0.9s ease-out 0.1s' }}
          />

          {SAMPLE_RATE_TREND.map((pt, idx) => {
            const x = getX(idx);
            const active = idx === activeIdx;
            return (
              <g key={pt.month}>
                {active && (
                  <line
                    x1={x}
                    x2={x}
                    y1={padT}
                    y2={height - padB}
                    stroke="#cbd5e1"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx={x}
                  cy={getY(pt.homeLoanAvg)}
                  r={active ? 5 : 3.5}
                  fill="#155eef"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <circle
                  cx={x}
                  cy={getY(pt.fdBest)}
                  r={active ? 5 : 3.5}
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <rect
                  x={x - 24}
                  y={padT}
                  width={48}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                />
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={active ? '700' : '500'}
                  fill={active ? '#155eef' : '#64748b'}
                >
                  {pt.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        Hover or tap a month ({activePoint.month}: FD {activePoint.fdBest.toFixed(2)}% · Home Loan{' '}
        {activePoint.homeLoanAvg.toFixed(2)}% · Benchmark {activePoint.repoRate.toFixed(2)}%). Plotted values represent sample trend data for illustration only.
      </p>
    </section>
  );
}
