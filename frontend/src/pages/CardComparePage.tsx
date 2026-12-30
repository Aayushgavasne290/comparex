import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BestTwoCardCombo,
  CardMatchItem,
  compareCards,
} from '../api/cards';
import { AiFaqSection, FaqItem } from '../components/AiFaqSection';
import { CardBreakdownModal } from '../components/cards/CardBreakdownModal';
import { CardPreviewBadge } from '../components/cards/CardPreviewBadge';
import { CibilScoreGate } from '../components/CibilScoreGate';
import {
  CompareColumnItem,
  CompareDrawerModal,
  CompareSelectionBar,
} from '../components/comparisons/CompareDrawerModal';
import { SaveShareWidget } from '../components/comparisons/SaveShareWidget';
import {
  EmptyResultsIllustration,
  ErrorReconnectIllustration,
} from '../components/illustrations/FlowStateIllustrations';
import { BankBadge } from '../components/loans/BankBadge';
import { Navbar } from '../components/Navbar';
import { formatInr } from '../data/fdRates';
import {
  answerCardComparisonQuestion,
  CARD_QUICK_PROMPTS,
} from '../utils/faqAssistant';

type SpendKey = 'food' | 'fuel' | 'shopping' | 'travel' | 'other';

interface SpendCategoryCard {
  key: Exclude<SpendKey, 'other'>;
  label: string;
  image: string;
  imageAlt: string;
}

const SPEND_CATEGORY_CARDS: readonly SpendCategoryCard[] = [
  {
    key: 'food',
    label: 'Food & Dining',
    image: '/images/card-food.jpg',
    imageAlt: 'Fine dining plate on restaurant table',
  },
  {
    key: 'fuel',
    label: 'Fuel',
    image: '/images/card-fuel.jpg',
    imageAlt: 'Fuel pump nozzles at petrol station',
  },
  {
    key: 'shopping',
    label: 'Shopping',
    image: '/images/card-shopping.jpg',
    imageAlt: 'Clothing boutique store racks',
  },
  {
    key: 'travel',
    label: 'Travel',
    image: '/images/card-travel.jpg',
    imageAlt: 'Tropical beach ocean sunset',
  },
] as const;

const SPEND_FIELDS: ReadonlyArray<{ key: SpendKey; label: string }> = [
  { key: 'food', label: 'Food' },
  { key: 'fuel', label: 'Fuel' },
  { key: 'shopping', label: 'Shopping' },
  { key: 'travel', label: 'Travel' },
  { key: 'other', label: 'Other' },
];

function formatFeeBreakEvenText(card: CardMatchItem): string {
  if (card.annualFee <= 0) {
    return 'No annual fee';
  }
  if (card.feeBreakEvenMonthlySpend === null) {
    return 'Not recoverable';
  }
  return `${formatInr(card.feeBreakEvenMonthlySpend)}/mo`;
}

function CardCompareContent({ cibilScore }: { cibilScore: number }) {
  const [spend, setSpend] = useState<Record<SpendKey, number>>({
    food: 12000,
    fuel: 6000,
    shopping: 15000,
    travel: 8000,
    other: 9000,
  });
  const [focusedCategory, setFocusedCategory] =
    useState<Exclude<SpendKey, 'other'>>('food');
  const [cards, setCards] = useState<CardMatchItem[]>([]);
  const [bestCombo, setBestCombo] = useState<BestTwoCardCombo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedCard, setSelectedCard] = useState<CardMatchItem | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const inputRefs = useRef<Partial<Record<SpendKey, HTMLInputElement | null>>>(
    {},
  );

  const totalMonthlySpend = useMemo(
    () =>
      spend.food + spend.fuel + spend.shopping + spend.travel + spend.other,
    [spend],
  );

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await compareCards({
          ...spend,
          cibilScore,
        });
        if (active) {
          setCards(data.cards);
          setBestCombo(data.bestTwoCardCombo ?? null);
        }
      } catch {
        if (active) {
          setCards([]);
          setBestCombo(null);
          setError('Unable to load credit card matches right now.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [spend, cibilScore, retryCount]);

  const handleSpendChange = (key: SpendKey, rawValue: number) => {
    const clamped = Math.min(Math.max(Math.round(rawValue || 0), 0), 500000);
    setSpend((prev) => ({ ...prev, [key]: clamped }));
  };

  const bestCard = cards[0] ?? null;
  const maxBenefit = useMemo(() => {
    if (cards.length === 0) return 1;
    return Math.max(...cards.map((card) => Math.max(card.netBenefit, 0)), 1);
  }, [cards]);

  const toggleCompareCard = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const selectedCompareCards: CompareColumnItem[] = useMemo(
    () =>
      compareIds
        .map((id) => cards.find((c) => c.id === id))
        .filter((c): c is CardMatchItem => Boolean(c))
        .map((card) => ({
          id: card.id,
          name: card.cardName,
          subtitle: card.bankName,
          badge: card.cibilEligible
            ? 'CIBIL Eligible'
            : `Prefers ${card.minCibilScore}+`,
          metrics: [
            { label: 'Best Reward Category', value: card.bestRewardLabel },
            { label: 'Reward Rate', value: card.rewardRateDisplay },
            {
              label: 'Est. Annual Rewards',
              value: formatInr(card.estimatedAnnualRewards),
            },
            { label: 'Annual Fee', value: formatInr(card.annualFee) },
            { label: 'Fee Break-Even', value: formatFeeBreakEvenText(card) },
            {
              label: 'Net Annual Benefit',
              value: formatInr(card.netBenefit),
              highlight: true,
            },
          ],
        })),
    [compareIds, cards],
  );

  const cardFaqs: FaqItem[] = [
    {
      question: 'Why does net annual benefit subtract the annual fee?',
      answer:
        'A high-reward card with a ₹5,000 fee only beats a ₹1,000 fee card if your annual category spend generates enough extra rewards to cover the higher fee.',
    },
    {
      question: 'How does my CIBIL score affect credit card eligibility?',
      answer:
        'Card issuers set a minimum CIBIL score for each card based on its tier and benefits. Cards whose minimum score requirement exceeds your saved CIBIL score are flagged so you can compare eligible options.',
    },
    {
      question: 'How should I split my monthly spend across categories?',
      answer:
        'Enter your average monthly spends on Food, Fuel, Shopping, Travel, and Other so the matcher weights each card by where your money actually goes.',
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
          Credit Cards
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-[2.15rem]">
          Benefit matcher &amp; AI assistant
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 sm:text-base">
          Build your monthly spending pattern and compare estimated annual card
          value after fees.
        </p>
      </div>

      <section
        aria-label="Monthly spending pattern"
        className="rounded-[22px] border border-slate-200/90 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Monthly spending pattern
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Adjust each category to update the comparison instantly.
            </p>
          </div>

          <div className="rounded-2xl bg-blue-50/70 px-4 py-2.5 text-right">
            <p className="text-[11px] font-semibold text-[#155eef]">
              Total monthly spend
            </p>
            <p className="text-lg font-bold tabular-nums text-slate-900">
              {formatInr(totalMonthlySpend)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {SPEND_CATEGORY_CARDS.map((category) => {
            const active = focusedCategory === category.key;
            return (
              <button
                key={category.key}
                type="button"
                onClick={() => {
                  setFocusedCategory(category.key);
                  inputRefs.current[category.key]?.focus();
                }}
                className={`group relative h-24 overflow-hidden rounded-2xl border text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] sm:h-28 ${
                  active
                    ? 'border-[#155eef] ring-2 ring-[#155eef]/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <img
                  src={category.image}
                  alt={category.imageAlt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
                {active && (
                  <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#155eef] text-white shadow">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3 w-3"
                    >
                      <polyline points="4 10.5 8 14.5 16 6.5" />
                    </svg>
                  </span>
                )}
                <span className="absolute bottom-2.5 left-3 text-xs font-semibold text-white sm:text-sm">
                  {category.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SPEND_FIELDS.map((field) => {
            const isHighlighted = field.key === focusedCategory;
            return (
              <div
                key={field.key}
                className={`rounded-2xl border p-3.5 transition ${
                  isHighlighted
                    ? 'border-[#155eef]/70 bg-blue-50/20'
                    : 'border-slate-200/90 bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor={`spend-${field.key}`}
                    className="font-semibold text-slate-700"
                  >
                    {field.label}
                  </label>
                  <span className="text-slate-400">/mo</span>
                </div>

                <div className="relative mt-2">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-xs font-semibold text-slate-400">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      inputRefs.current[field.key] = el;
                    }}
                    id={`spend-${field.key}`}
                    type="number"
                    min={0}
                    max={500000}
                    step={500}
                    value={spend[field.key]}
                    onChange={(e) =>
                      handleSpendChange(field.key, Number(e.target.value))
                    }
                    className="block w-full rounded-xl border border-slate-200 bg-white py-2 pl-7 pr-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
                  />
                </div>

                <input
                  type="range"
                  aria-label={`${field.label} monthly spend slider`}
                  min={0}
                  max={50000}
                  step={500}
                  value={Math.min(spend[field.key], 50000)}
                  onChange={(e) =>
                    handleSpendChange(field.key, Number(e.target.value))
                  }
                  className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#155eef]"
                />
              </div>
            );
          })}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700"
        >
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-rose-200/70 bg-white p-0.5">
              <ErrorReconnectIllustration className="h-full w-full" />
            </div>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setRetryCount((prev) => prev + 1)}
            className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="h-28 animate-pulse rounded-[20px] border border-slate-200 bg-white" />
          <div className="h-64 animate-pulse rounded-[20px] border border-slate-200 bg-white" />
        </div>
      ) : bestCard ? (
        <>
          <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-emerald-200 bg-gradient-to-r from-emerald-50/60 via-white to-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-center gap-4">
              <BankBadge bankName={bestCard.bankName} logoPath={bestCard.bankLogoPath} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                    Best Match
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-emerald-800 sm:text-sm">
                    {formatInr(bestCard.netBenefit)} estimated net annual
                    benefit
                  </span>
                </div>
                <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                  {bestCard.cardName}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Fee break-even at current mix:{' '}
                  <span className="font-semibold text-slate-700">
                    {formatFeeBreakEvenText(bestCard)}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedCard(bestCard)}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#155eef] shadow-sm transition hover:border-blue-200 hover:bg-blue-50/40"
            >
              View full breakdown
            </button>
          </div>

          {bestCombo && (
            <section
              aria-label="Best two-card combo"
              className="rounded-[20px] border border-blue-200/90 bg-gradient-to-br from-blue-50/60 via-white to-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-blue-100 pb-4 lg:flex-row lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#155eef] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                      Best Two-Card Combo
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700">
                      +{formatInr(bestCombo.extraBenefitOverBestSingle)}/yr more
                      than best single card
                    </span>
                    {!bestCombo.cibilEligible && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                        One or both cards prefer higher CIBIL
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900 sm:text-xl">
                    {bestCombo.cardA.cardName} + {bestCombo.cardB.cardName}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Each spending category is assigned to whichever card gives
                    the higher reward after any stored caps and both annual
                    fees.
                  </p>
                </div>

                <div className="grid shrink-0 grid-cols-3 gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-right">
                  <div>
                    <p className="text-[11px] text-slate-500">Combo rewards</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                      {formatInr(bestCombo.estimatedAnnualRewards)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Both fees</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-600">
                      {formatInr(bestCombo.combinedAnnualFee)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Net benefit</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700">
                      {formatInr(bestCombo.netBenefit)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {bestCombo.categoryAssignments.map((item) => (
                  <div
                    key={item.category}
                    className="rounded-xl border border-slate-200/80 bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-500">
                        {item.label}
                      </span>
                      <span className="font-bold text-emerald-700">
                        {item.rewardRate.toFixed(1)}%
                      </span>
                    </div>
                    <p
                      title={item.assignedCardName}
                      className="mt-1.5 truncate text-xs font-bold text-slate-900"
                    >
                      {item.assignedCardName}
                    </p>
                    <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                      {formatInr(item.annualReward)}/yr reward
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section
            aria-label="Estimated annual net benefit"
            className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                Estimated annual net benefit
              </h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#155eef]">
                Ranked by Highest Estimated Net Benefit
              </span>
            </div>

            <div className="mt-6 space-y-4">
              {cards.map((card, index) => {
                const widthPercent =
                  card.netBenefit <= 0
                    ? 6
                    : Math.max(
                        Math.round((card.netBenefit / maxBenefit) * 100),
                        10,
                      );
                const isBest = index === 0;
                return (
                  <div
                    key={card.id}
                    className="flex items-center gap-3 sm:gap-4"
                  >
                    <div className="flex w-36 shrink-0 items-center gap-2.5 sm:w-44">
                      <BankBadge bankName={card.bankName} logoPath={card.bankLogoPath} size="sm" />
                      <span
                        title={card.cardName}
                        className="truncate text-xs font-medium text-slate-700 sm:text-sm"
                      >
                        {card.cardName}
                      </span>
                    </div>

                    <div className="h-7 flex-1 overflow-hidden rounded-lg bg-slate-100">
                      <div
                        style={{ width: `${widthPercent}%` }}
                        className={`h-full rounded-lg transition-all duration-300 ${
                          isBest ? 'bg-[#059669]' : 'bg-[#155eef]'
                        }`}
                      />
                    </div>

                    <span className="w-20 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-700 sm:w-24 sm:text-sm">
                      {formatInr(card.netBenefit)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section
            aria-label="Matched cards"
            className="overflow-hidden rounded-[20px] border border-slate-200/90 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-5">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                Matched cards
              </h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Ranked by highest estimated net benefit
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3.5 pl-6 pr-3">Card Preview</th>
                    <th className="px-3 py-3.5">Card &amp; Bank</th>
                    <th className="px-3 py-3.5">Best Reward</th>
                    <th className="px-3 py-3.5">Reward Rate</th>
                    <th className="px-3 py-3.5">Est. Annual Rewards</th>
                    <th className="px-3 py-3.5">Annual Fee</th>
                    <th className="px-3 py-3.5">Fee Break-Even</th>
                    <th className="px-3 py-3.5">Net Benefit</th>
                    <th className="py-3.5 pl-3 pr-6 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {cards.map((card, index) => {
                    const isSelectedCompare = compareIds.includes(card.id);
                    return (
                    <tr
                      key={card.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="py-4 pl-6 pr-3">
                        <CardPreviewBadge
                          bankName={card.bankName}
                          bankLogoPath={card.bankLogoPath}
                          cardImageUrl={card.cardImageUrl}
                          cardName={card.cardName}
                          tierLabel={card.tierLabel}
                          theme={card.cardTheme}
                        />
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <span className="w-6 text-xs font-semibold text-slate-400">
                            #{index + 1}
                          </span>
                          <BankBadge bankName={card.bankName} logoPath={card.bankLogoPath} size="md" />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {card.cardName}
                            </p>
                            {!card.cibilEligible && (
                              <p className="text-[11px] font-medium text-amber-600">
                                Prefers {card.minCibilScore}+ CIBIL
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 text-slate-600">
                        {card.bestRewardLabel}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 font-semibold text-emerald-700">
                        {card.rewardRateDisplay}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 tabular-nums text-slate-700">
                        {formatInr(card.estimatedAnnualRewards)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 tabular-nums text-slate-600">
                        {formatInr(card.annualFee)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <p className="text-xs font-semibold tabular-nums text-slate-800">
                          {formatFeeBreakEvenText(card)}
                        </p>
                        {card.annualFee > 0 &&
                          card.feeBreakEvenMonthlySpend !== null && (
                            <p className="text-[11px] text-slate-400">
                              on current mix
                            </p>
                          )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 font-bold tabular-nums text-slate-900">
                        {formatInr(card.netBenefit)}
                      </td>
                      <td className="py-4 pl-3 pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            aria-pressed={isSelectedCompare}
                            onClick={() => toggleCompareCard(card.id)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                              isSelectedCompare
                                ? 'border-[#155eef] bg-blue-50 text-[#155eef]'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {isSelectedCompare ? 'Selected' : '+ Compare'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCard(card)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#155eef] transition hover:bg-blue-50"
                          >
                            Breakdown
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <SaveShareWidget
            tool="CARDS"
            defaultTitle={`Cards · ${formatInr(totalMonthlySpend)}/mo spend`}
            inputSummary={{
              MonthlySpend: formatInr(totalMonthlySpend),
              Food: formatInr(spend.food),
              Shopping: formatInr(spend.shopping),
              Travel: formatInr(spend.travel),
              CibilScore: cibilScore,
            }}
            resultSummary={cards.slice(0, 6).map((c, idx) => ({
              Rank: `#${idx + 1}`,
              Card: `${c.bankName} ${c.cardName}`,
              Rewards: formatInr(c.estimatedAnnualRewards),
              AnnualFee: formatInr(c.annualFee),
              BreakEven: formatFeeBreakEvenText(c),
              NetBenefit: formatInr(c.netBenefit),
            }))}
          />
        </>
      ) : (
        <div className="rounded-[20px] border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          <div className="mx-auto mb-3 h-36 w-36">
            <EmptyResultsIllustration className="h-full w-full" />
          </div>
          No credit card matches available yet. Ensure credit cards are seeded
          in the backend.
        </div>
      )}

      <AiFaqSection
        title="CompareX FAQ Assistant"
        contextSummary="Using your live credit card comparison"
        placeholder="Ask about rewards, fuel, fees, or why this card is ranked first..."
        faqs={cardFaqs}
        quickPrompts={CARD_QUICK_PROMPTS}
        onAskQuestion={(question) =>
          answerCardComparisonQuestion(question, {
            cards,
            bestCombo,
            spend,
            monthlySpend: totalMonthlySpend,
            cibilScore,
          })
        }
      />

      <CardBreakdownModal
        card={selectedCard}
        monthlySpend={totalMonthlySpend}
        cibilScore={cibilScore}
        onClose={() => setSelectedCard(null)}
      />

      <CompareSelectionBar
        selectedItems={selectedCompareCards}
        onClear={() => setCompareIds([])}
        onOpenCompare={() => setCompareModalOpen(true)}
      />

      <CompareDrawerModal
        open={compareModalOpen}
        title="Credit Cards Side-by-Side Compare"
        items={selectedCompareCards}
        onRemoveItem={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onClose={() => setCompareModalOpen(false)}
      />
    </main>
  );
}

export function CardComparePage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar />
      <CibilScoreGate toolName="Credit Cards">
        {(cibilScore) => <CardCompareContent cibilScore={cibilScore} />}
      </CibilScoreGate>
    </div>
  );
}
