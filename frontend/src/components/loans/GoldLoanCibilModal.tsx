import { useEffect, useState } from 'react';
import { CibilGaugeIllustration } from '../illustrations/FlowStateIllustrations';

interface GoldLoanCibilModalProps {
  open: boolean;
  cibilScore: number;
  onClose: () => void;
  onCompareGoldLoans: () => void;
}

const TIMELINE_OPTIONS = [
  { months: 3, boost: 20, note: 'On-time payments start positive bureau reporting.' },
  { months: 6, boost: 45, note: 'Zero-DPD history strengthens lender confidence.' },
  { months: 12, boost: 75, note: 'Consistent track record helps unlock prime offers.' },
  { months: 18, boost: 95, note: 'Strong secured repayment history improves eligibility.' },
] as const;

export function GoldLoanCibilModal({
  open,
  cibilScore,
  onClose,
  onCompareGoldLoans,
}: GoldLoanCibilModalProps) {
  const [selectedMonths, setSelectedMonths] = useState<number>(12);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const activeStep =
    TIMELINE_OPTIONS.find((item) => item.months === selectedMonths) ??
    TIMELINE_OPTIONS[2];
  const simulatedScore = Math.min(850, cibilScore + activeStep.boost);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gold-cibil-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 bg-[#0f172a] px-6 py-5 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-semibold text-emerald-300">
              CIBIL Score Builder Insight
            </span>
            <h2
              id="gold-cibil-modal-title"
              className="mt-2 text-xl font-bold tracking-tight sm:text-2xl"
            >
              Use a Gold Loan to strengthen a low CIBIL score
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close CIBIL builder guide"
            className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="grid items-center gap-6 p-6 md:grid-cols-[200px_1fr]">
          <div className="mx-auto text-center">
            <div className="mx-auto w-44">
              <CibilGaugeIllustration score={simulatedScore} className="h-auto w-full" />
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Illustrative trajectory:{' '}
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {cibilScore} → ~{simulatedScore}
              </span>
            </p>
          </div>

          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Many borrowers with low or new CIBIL scores struggle to get
              unsecured loans. Because a Gold Loan is backed by gold jewelry
              (up to 75% RBI LTV), banks approve it more easily—and paying
              monthly EMIs on time reports fresh positive history to CIBIL.
            </p>

            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Simulate regular on-time Gold Loan EMIs:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TIMELINE_OPTIONS.map((option) => (
                  <button
                    key={option.months}
                    type="button"
                    onClick={() => setSelectedMonths(option.months)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selectedMonths === option.months
                        ? 'bg-[#155eef] text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {option.months} Months
                  </button>
                ))}
              </div>
              <p className="mt-2 rounded-xl bg-blue-50/60 px-3 py-2 text-xs text-slate-700 dark:bg-blue-950/40 dark:text-slate-200">
                {activeStep.note}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={onCompareGoldLoans}
                className="rounded-xl bg-[#155eef] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
              >
                Compare Gold Loan Rates →
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
