import { useState } from 'react';
import { RBI_GUIDELINES, RbiCategory } from '../../data/rbiGuidelines';

type CategoryFilter = 'ALL' | RbiCategory;

const FILTER_OPTIONS: readonly { value: CategoryFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'Deposits', label: 'Deposits' },
  { value: 'Loans', label: 'Loans' },
  { value: 'Credit Cards', label: 'Credit Cards' },
  { value: 'Grievance & Credit', label: 'Grievance & Credit' },
] as const;

export function RbiGuidelinesSection() {
  const [filter, setFilter] = useState<CategoryFilter>('ALL');

  const visibleRules =
    filter === 'ALL'
      ? RBI_GUIDELINES
      : RBI_GUIDELINES.filter((rule) => rule.category === filter);

  return (
    <section
      id="rbi-guidelines"
      aria-labelledby="rbi-guidelines-heading"
      className="scroll-mt-24 space-y-5"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
            RBI Guidelines &amp; Regulations
          </p>
          <h2
            id="rbi-guidelines-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]"
          >
            Know your banking rights before you choose
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Essential Reserve Bank of India consumer protections across
            deposits, loans, credit cards, and credit reports.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter RBI guidelines by category"
          className="flex flex-wrap gap-1.5"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                  active
                    ? 'bg-[#155eef] text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {visibleRules.map((rule) => (
          <article
            key={rule.id}
            className="flex h-full flex-col justify-between rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm transition hover:border-blue-200/80"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-400">
                  {rule.category}
                </span>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#155eef]">
                  {rule.badge}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-bold tracking-tight text-slate-900">
                {rule.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {rule.summary}
              </p>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                {rule.highlights.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#155eef]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
              <span className="font-medium text-slate-400">
                RBI Consumer Safeguard
              </span>
              <a
                href={rule.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#155eef] hover:underline"
              >
                {rule.officialLabel} ↗
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
