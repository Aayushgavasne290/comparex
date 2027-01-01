import { useState } from 'react';
import {
  RBI_GUIDELINES,
  RBI_HANDBOOK_PDF_URL,
  RbiCategory,
} from '../../data/rbiGuidelines';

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
            className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem] dark:text-white"
          >
            Know your banking rights before you choose
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Essential Reserve Bank of India consumer protections across
            deposits, loans, credit cards, and credit reports.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2.5 lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={RBI_HANDBOOK_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-[#155eef] transition hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] dark:border-blue-500/30 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/50"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              View RBI Handbook (PDF)
            </a>
            <a
              href={RBI_HANDBOOK_PDF_URL}
              download="CompareX-RBI-Consumer-Guidelines.pdf"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download PDF
            </a>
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
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {visibleRules.map((rule) => (
          <article
            key={rule.id}
            className="cx-card-lift flex h-full flex-col justify-between rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm hover:border-blue-200/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/40"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-400">
                  {rule.category}
                </span>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#155eef] dark:bg-blue-950/50 dark:text-blue-300">
                  {rule.badge}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {rule.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {rule.summary}
              </p>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                {rule.highlights.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 sm:text-[13px] dark:text-slate-300"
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

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
              <div className="flex items-center gap-3">
                <a
                  href={rule.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50/70 px-2.5 py-1 font-semibold text-[#155eef] transition hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/50"
                >
                  Open PDF
                </a>
                <a
                  href={rule.pdfUrl}
                  download
                  className="font-medium text-slate-500 transition hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Download
                </a>
              </div>
              <a
                href={rule.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#155eef] hover:underline dark:text-blue-400"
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
