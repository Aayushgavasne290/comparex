import { useEffect } from 'react';
import { formatInr } from '../../data/fdRates';
import {
  CalculatedGoldLoanOffer,
  calculateRequiredGoldGrams,
  GOLD_RATE_PER_GRAM_INR,
  GoldLoanSchemeType,
  GoldPurity,
  RBI_MAX_GOLD_LTV_PERCENT,
} from '../../data/goldLoans';
import { BankLogo } from '../fd/BankLogo';

interface GoldLoanBreakdownModalProps {
  offer: CalculatedGoldLoanOffer | null;
  principal: number;
  tenureMonths: number;
  purity: GoldPurity;
  pledgedGrams: number;
  onClose: () => void;
}

const SCHEME_EXPLANATIONS: Record<GoldLoanSchemeType, string> = {
  EMI: 'Equal monthly payments of principal + interest; each on-time EMI reports positive repayment history to CIBIL.',
  BULLET:
    'Interest accrues over the tenure and both principal + interest are settled together at maturity. Keep a close eye on the due date.',
  OVERDRAFT:
    'Pay monthly interest only on the credit limit you actually draw; ideal if your cash need fluctuates week to week.',
};

export function GoldLoanBreakdownModal({
  offer,
  principal,
  tenureMonths,
  purity,
  pledgedGrams,
  onClose,
}: GoldLoanBreakdownModalProps) {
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

  const requiredGrams = calculateRequiredGoldGrams(principal, purity);
  const requiredGoldValue = Math.round(
    requiredGrams * GOLD_RATE_PER_GRAM_INR[purity],
  );
  const ltvCovered = pledgedGrams >= requiredGrams;
  const shortfallGrams = Math.max(
    0,
    Math.round((requiredGrams - pledgedGrams) * 10) / 10,
  );

  const outflowLabel =
    offer.schemeType === 'BULLET'
      ? 'Effective Monthly Set-Aside'
      : offer.schemeType === 'OVERDRAFT'
        ? 'Monthly Interest (Full Limit)'
        : 'Monthly EMI';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gold-breakdown-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[22px] border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BankLogo src={offer.logoPath} name={offer.bankName} size="md" />
            <div>
              <h2
                id="gold-breakdown-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                {offer.bankName}
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {offer.schemeLabel} · {offer.interestRate.toFixed(2)}% p.a. ·{' '}
                {tenureMonths}m
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close gold loan breakdown"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {outflowLabel}
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatInr(offer.monthlyOutflow)}
              <span className="text-xs font-normal text-slate-400">/mo</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total Cost (Principal + Fees)
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {formatInr(offer.totalCost)}
            </p>
          </div>
        </div>

        <dl className="mt-5 divide-y divide-slate-100 text-sm dark:divide-slate-800">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">
              Principal borrowed
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatInr(principal)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">
              Total interest ({tenureMonths} months)
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatInr(offer.totalInterest)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">
              Processing fee ({offer.processingFeePercent.toFixed(2)}%)
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatInr(offer.processingFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">
              Min {purity} gold ({RBI_MAX_GOLD_LTV_PERCENT}% RBI LTV)
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">
              {requiredGrams.toFixed(1)}g ({formatInr(requiredGoldValue)})
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">
              Pledged gold check ({pledgedGrams.toFixed(1)}g)
            </dt>
            <dd
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                ltvCovered
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {ltvCovered
                ? 'Within 75% RBI LTV'
                : `Short by ${shortfallGrams.toFixed(1)}g`}
            </dd>
          </div>
        </dl>

        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs leading-relaxed text-slate-700 dark:border-blue-500/30 dark:bg-blue-950/30 dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-white">
            {offer.schemeType} Structure &amp; CIBIL Note
          </p>
          <p className="mt-1">{SCHEME_EXPLANATIONS[offer.schemeType]}</p>
          <p className="mt-1 font-medium text-[#155eef] dark:text-blue-300">
            {offer.cibilNote}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <a
            href={offer.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-xl bg-[#155eef] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
          >
            Official Gold Loan Terms ↗
          </a>
        </div>
      </div>
    </div>
  );
}
