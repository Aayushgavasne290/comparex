import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { HomeHighlights } from '../../api/home';

interface ToolkitSectionProps {
  highlights: HomeHighlights | null;
  loading: boolean;
}

interface ToolkitCardConfig {
  id: 'fd' | 'loans' | 'cards';
  title: string;
  description: string;
  to: string;
  image: string;
  imageAlt: string;
  icon: ReactNode;
  statText: string;
}

function formatRateText(value: number | null | undefined): string | null {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return null;
  }
  return Number.isInteger(value) ? `${value}` : `${value.toFixed(2).replace(/0$/, '')}`;
}

export function ToolkitSection({ highlights, loading }: ToolkitSectionProps) {
  const bestFd = formatRateText(highlights?.bestFdRate);
  const lowestLoan = formatRateText(highlights?.lowestHomeLoanRate);
  const bestCashback = formatRateText(highlights?.bestCashbackRate);

  const cards: ToolkitCardConfig[] = [
    {
      id: 'fd',
      title: 'Fixed Deposit Comparison',
      description: 'Rank maturity values across leading Indian banks.',
      to: '/fd-compare',
      image: '/images/toolkit-fd.jpg',
      imageAlt: 'Green plant sprout growing from a stack of coins representing fixed deposit growth',
      statText: bestFd ? `Up to ${bestFd}% p.a.` : 'Up to — p.a.',
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <path d="M3 10h18" />
          <path d="M5 10v8" />
          <path d="M9 10v8" />
          <path d="M15 10v8" />
          <path d="M19 10v8" />
          <path d="M2 18h20" />
          <path d="M12 3L2 8h20L12 3z" />
        </svg>
      ),
    },
    {
      id: 'loans',
      title: 'Loan & EMI Comparison',
      description: 'Compare EMIs, fees, and total borrowing cost.',
      to: '/loans',
      image: '/images/toolkit-loans.jpg',
      imageAlt: 'Miniature house model with keys on a wooden desk representing home loans',
      statText: lowestLoan ? `Rates from ${lowestLoan}%` : 'Rates from —',
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <line x1="8" y1="8" x2="16" y2="8" />
          <line x1="8" y1="12" x2="16" y2="12" />
          <line x1="8" y1="16" x2="12" y2="16" />
        </svg>
      ),
    },
    {
      id: 'cards',
      title: 'Credit Card Benefit Matcher',
      description: 'Find cards that reward the way you spend.',
      to: '/cards',
      image: '/images/toolkit-cards.jpg',
      imageAlt: 'Person holding a credit card above a laptop while comparing rewards',
      statText: bestCashback ? `Up to ${bestCashback}% cashback` : 'Up to — cashback',
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
          <line x1="6" y1="15" x2="10" y2="15" />
        </svg>
      ),
    },
  ];

  return (
    <section aria-labelledby="compare-now-heading">
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
          Compare Now
        </p>
        <h2
          id="compare-now-heading"
          className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]"
        >
          Your financial toolkit
        </h2>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.id}
            to={card.to}
            className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-slate-200/90 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] focus-visible:ring-offset-2"
          >
            <div className="h-36 w-full overflow-hidden bg-slate-100">
              <img
                src={card.image}
                alt={card.imageAlt}
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#155eef] transition-colors group-hover:bg-[#155eef] group-hover:text-white">
                  {card.icon}
                </div>
                <span
                  aria-hidden="true"
                  className="text-base text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#155eef]"
                >
                  →
                </span>
              </div>

              <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                {card.title}
              </h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-500">
                {card.description}
              </p>

              <div className="mt-6 flex items-center justify-between gap-3 pt-1">
                {loading ? (
                  <span
                    aria-label="Loading rate highlight"
                    className="h-4 w-28 animate-pulse rounded bg-emerald-100"
                  />
                ) : (
                  <span className="text-sm font-semibold text-emerald-700">
                    {card.statText}
                  </span>
                )}

                <span className="inline-flex shrink-0 items-center rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-[#155eef] transition-colors group-hover:bg-[#155eef] group-hover:text-white">
                  Launch Tool →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
