import { useEffect } from 'react';
import { LoanOfferItem } from '../../api/loans';
import { formatInr } from '../../data/fdRates';
import { BankBadge } from './BankBadge';

interface LoanBreakdownModalProps {
  offer: LoanOfferItem | null;
  principal: number;
  tenureYears: number;
  cibilScore: number;
  onClose: () => void;
}

export function LoanBreakdownModal({
  offer,
  principal,
  tenureYears,
  cibilScore,
  onClose,
}: LoanBreakdownModalProps) {
  useEffect(() => {
    if (!offer) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [offer, onClose]);

  if (!offer) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-breakdown-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[22px] border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BankBadge bankName={offer.bankName} size="lg" />
            <div>
              <h2
                id="loan-breakdown-title"
                className="text-lg font-bold text-slate-900"
              >
                {offer.bankName}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {offer.interestRate.toFixed(2)}% p.a. · {tenureYears}{' '}
                {tenureYears === 1 ? 'year' : 'years'} tenure
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close breakdown modal"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">Monthly EMI</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700">
              {formatInr(offer.emi)}/mo
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total borrowing cost</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
              {formatInr(offer.totalCost)}
            </p>
          </div>
        </div>

        <dl className="mt-5 divide-y divide-slate-100 text-sm">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500">Principal borrowed</dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              {formatInr(principal)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500">Total interest payable</dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              {formatInr(offer.totalInterest)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500">Processing fee</dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              {formatInr(offer.processingFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500">
              CIBIL fit (yours: {cibilScore})
            </dt>
            <dd
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                offer.cibilEligible
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {offer.cibilEligible
                ? `Eligible (${offer.minCibilScore}+)`
                : `Prefers ${offer.minCibilScore}+`}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          {offer.officialUrl && (
            <a
              href={offer.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl bg-[#155eef] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
            >
              Visit Official Lender Site ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
