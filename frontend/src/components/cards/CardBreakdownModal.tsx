import { useEffect } from 'react';
import { CardMatchItem } from '../../api/cards';
import { formatInr } from '../../data/fdRates';
import { BankBadge } from '../loans/BankBadge';

interface CardBreakdownModalProps {
  card: CardMatchItem | null;
  monthlySpend: number;
  cibilScore: number;
  onClose: () => void;
}

export function CardBreakdownModal({
  card,
  monthlySpend,
  cibilScore,
  onClose,
}: CardBreakdownModalProps) {
  useEffect(() => {
    if (!card) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [card, onClose]);

  if (!card) {
    return null;
  }

  const categoryRows = [
    { label: 'Food & Dining rewards', value: card.categoryBreakdown.food },
    { label: 'Fuel rewards', value: card.categoryBreakdown.fuel },
    { label: 'Shopping rewards', value: card.categoryBreakdown.shopping },
    { label: 'Travel rewards', value: card.categoryBreakdown.travel },
    { label: 'Other spend rewards', value: card.categoryBreakdown.other },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-breakdown-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[22px] border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BankBadge bankName={card.bankName} size="lg" />
            <div>
              <h2
                id="card-breakdown-title"
                className="text-lg font-bold text-slate-900"
              >
                {card.cardName}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {card.bankName} · {card.rewardRateDisplay} ({card.bestRewardLabel})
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

        <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4">
          <div>
            <p className="text-[11px] text-slate-500">Est. rewards/yr</p>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
              {formatInr(card.estimatedAnnualRewards)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Annual fee</p>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-700">
              {formatInr(card.annualFee)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Net benefit/yr</p>
            <p className="mt-1 text-base font-bold tabular-nums text-emerald-700">
              {formatInr(card.netBenefit)}
            </p>
          </div>
        </div>

        <dl className="mt-5 divide-y divide-slate-100 text-sm">
          {categoryRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between py-2"
            >
              <dt className="text-slate-500">{row.label}</dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {formatInr(row.value)}
              </dd>
            </div>
          ))}
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500">
              Annual spend ({formatInr(monthlySpend)}/mo)
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              {formatInr(monthlySpend * 12)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500">Fee break-even (current mix)</dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              {card.annualFee <= 0
                ? 'No annual fee'
                : card.feeBreakEvenMonthlySpend !== null
                  ? `${formatInr(card.feeBreakEvenMonthlySpend)}/mo`
                  : 'Not recoverable on mix'}
            </dd>
          </div>
          {card.monthlyRewardCap !== null &&
            card.monthlyRewardCap !== undefined && (
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Monthly reward cap</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {formatInr(card.monthlyRewardCap)}/mo
                </dd>
              </div>
            )}
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500">CIBIL fit (yours: {cibilScore})</dt>
            <dd
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                card.cibilEligible
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {card.cibilEligible
                ? `Eligible (${card.minCibilScore}+)`
                : `Prefers ${card.minCibilScore}+`}
            </dd>
          </div>
        </dl>

        {card.officialUrl && (
          <div className="mt-6 flex justify-end">
            <a
              href={card.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl bg-[#155eef] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
            >
              Visit Card Details Page ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
