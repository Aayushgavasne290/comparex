import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BankLogo } from '../components/fd/BankLogo';
import { AnimeAvatar, getUserAvatar } from '../components/ui/AnimeAvatar';
import { Card } from '../components/ui/Card';
import { CompareXLogo } from '../components/ui/CompareXLogo';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useAuth } from '../context/AuthContext';
import {
  BANK_FD_INSTITUTIONS,
  CalculatedFdOffer,
  calculateFdOffers,
  CustomerCategory,
  DurationUnit,
  formatInr,
  INSTITUTION_TYPE_LABELS,
  InstitutionType,
} from '../data/fdRates';

type TopTab = 'FD' | 'LOANS' | 'CARDS';

const CATEGORY_OPTIONS = [
  { value: 'REGULAR', label: 'Regular' },
  { value: 'SENIOR', label: 'Senior Citizen' },
] as const;

const TYPE_FILTER_OPTIONS = [
  { value: 'ALL', label: `All (${BANK_FD_INSTITUTIONS.length})` },
  { value: 'PUBLIC_BANK', label: 'Public' },
  { value: 'PRIVATE_BANK', label: 'Private' },
  { value: 'NBFC', label: 'NBFC' },
] as const;

export function FdComparePage() {
  const { user } = useAuth();

  const [activeTopTab, setActiveTopTab] = useState<TopTab>('FD');
  const [amountInput, setAmountInput] = useState('500000');
  const [durationInput, setDurationInput] = useState('3');
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('YEARS');
  const [category, setCategory] = useState<CustomerCategory>('REGULAR');
  const [typeFilter, setTypeFilter] = useState<InstitutionType | 'ALL'>('ALL');
  const [selectedOffer, setSelectedOffer] = useState<CalculatedFdOffer | null>(
    null,
  );

  const principal = useMemo(() => {
    const parsed = Number(amountInput.replace(/[^\d]/g, ''));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [amountInput]);

  const handleAmountChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 11);
    setAmountInput(digitsOnly);
  };

  const durationMonths = useMemo(() => {
    const parsed = Number(durationInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    const rawMonths =
      durationUnit === 'YEARS' ? Math.round(parsed * 12) : Math.round(parsed);
    return Math.min(Math.max(rawMonths, 1), 120);
  }, [durationInput, durationUnit]);

  const offers = useMemo(
    () =>
      calculateFdOffers({
        principal,
        durationMonths,
        category,
        typeFilter,
      }),
    [principal, durationMonths, category, typeFilter],
  );

  const bestOffer = offers[0] ?? null;
  const maxInterest = bestOffer ? Math.max(bestOffer.interestEarned, 1) : 1;

  const topTabClass = (tab: TopTab) =>
    `px-4 py-4 text-sm font-medium transition border-b-2 whitespace-nowrap ${
      activeTopTab === tab
        ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-700'
        : 'border-transparent text-slate-600 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Top Public Comparison Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to={user ? '/dashboard' : '/login'}
            className="flex items-center py-2.5"
          >
            <CompareXLogo theme="light" size="md" />
          </Link>

          <nav
            aria-label="Comparison categories"
            className="hidden items-center gap-1 md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveTopTab('FD')}
              className={topTabClass('FD')}
            >
              Compare FD Rates Free (No Login Required)
            </button>
            <button
              type="button"
              onClick={() => setActiveTopTab('LOANS')}
              className={topTabClass('LOANS')}
            >
              Loans &amp; EMI
            </button>
            <button
              type="button"
              onClick={() => setActiveTopTab('CARDS')}
              className={topTabClass('CARDS')}
            >
              Credit Cards
            </button>
          </nav>

          <div className="flex items-center gap-3 py-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
              >
                <AnimeAvatar avatarId={getUserAvatar(user)} size="sm" />
                <span>Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl bg-[#0b4ef6] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0940d1]"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        </div>

        <nav
          aria-label="Mobile comparison categories"
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 md:hidden"
        >
          <button
            type="button"
            onClick={() => setActiveTopTab('FD')}
            className={topTabClass('FD')}
          >
            FD Rates (No Login)
          </button>
          <button
            type="button"
            onClick={() => setActiveTopTab('LOANS')}
            className={topTabClass('LOANS')}
          >
            Loans &amp; EMI
          </button>
          <button
            type="button"
            onClick={() => setActiveTopTab('CARDS')}
            className={topTabClass('CARDS')}
          >
            Credit Cards
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        {activeTopTab !== 'FD' ? (
          <Card className="mx-auto max-w-2xl p-8 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0b4ef6]">
              Coming Next
            </p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              {activeTopTab === 'LOANS'
                ? 'Loans & EMI Comparison'
                : 'Credit Cards Comparison'}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              This module will be added in an upcoming step. Right now, all{' '}
              {BANK_FD_INSTITUTIONS.length} banks &amp; NBFCs are live under FD
              Rates comparison.
            </p>
            <button
              type="button"
              onClick={() => setActiveTopTab('FD')}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#0b4ef6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0940d1]"
            >
              Back to FD Comparison
            </button>
          </Card>
        ) : (
          <>
            {/* Page Heading */}
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0b4ef6]">
                Fixed Deposits
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-[2.15rem]">
                Compare FD returns
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 sm:text-base">
                Estimate maturity values using quarterly compounding and rank{' '}
                {BANK_FD_INSTITUTIONS.length} leading Indian banks &amp; NBFCs
                by expected returns.
              </p>
            </div>

            {/* Main 2-Column Layout */}
            <div className="grid items-start gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
              {/* Left Deposit Input Card */}
              <Card className="min-w-0 overflow-hidden p-6 lg:sticky lg:top-24">
                <h2 className="text-base font-bold text-slate-900">
                  Your deposit
                </h2>

                <div className="mt-5 space-y-5">
                  {/* Investment Amount */}
                  <div>
                    <label
                      htmlFor="fd-amount"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Investment amount
                    </label>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-semibold text-slate-400">
                        ₹
                      </span>
                      <input
                        id="fd-amount"
                        type="text"
                        inputMode="numeric"
                        maxLength={11}
                        value={amountInput}
                        onChange={(e) => handleAmountChange(e.target.value)}
                        placeholder="500000"
                        className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-3.5 text-sm font-semibold tabular-nums text-slate-900 transition focus:border-[#0b4ef6] focus:outline-none focus:ring-2 focus:ring-[#0b4ef6]/15"
                      />
                    </div>
                  </div>

                  {/* Deposit Duration */}
                  <div>
                    <label
                      htmlFor="fd-duration"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Deposit duration
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                      <input
                        id="fd-duration"
                        type="number"
                        min={1}
                        max={durationUnit === 'YEARS' ? 10 : 120}
                        value={durationInput}
                        onChange={(e) => setDurationInput(e.target.value)}
                        className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition focus:border-[#0b4ef6] focus:outline-none focus:ring-2 focus:ring-[#0b4ef6]/15"
                      />
                      <select
                        aria-label="Duration unit"
                        value={durationUnit}
                        onChange={(e) =>
                          setDurationUnit(e.target.value as DurationUnit)
                        }
                        className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 transition focus:border-[#0b4ef6] focus:outline-none focus:ring-2 focus:ring-[#0b4ef6]/15"
                      >
                        <option value="YEARS">Years</option>
                        <option value="MONTHS">Months</option>
                      </select>
                    </div>
                    {durationMonths > 0 && durationMonths < 12 && (
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        NBFC FDs require a minimum 12-month tenure; showing bank
                        FDs for {durationMonths} month
                        {durationMonths === 1 ? '' : 's'}.
                      </p>
                    )}
                  </div>

                  {/* Customer Category */}
                  <SegmentedControl
                    label="Customer category"
                    options={CATEGORY_OPTIONS}
                    value={category}
                    onChange={setCategory}
                  />

                  {/* Institution Filter */}
                  <SegmentedControl
                    label="Institution filter"
                    options={TYPE_FILTER_OPTIONS}
                    value={typeFilter}
                    onChange={setTypeFilter}
                  />

                  {/* Best Estimated Maturity Summary Box */}
                  {bestOffer ? (
                    <div className="overflow-hidden rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-4">
                      <p className="text-xs font-medium text-emerald-700">
                        Best estimated maturity
                      </p>
                      <p className="mt-1 break-all text-xl font-bold tracking-tight tabular-nums text-emerald-900 sm:text-2xl">
                        {formatInr(bestOffer.maturityAmount)}
                      </p>
                      <p className="mt-0.5 break-words text-xs font-medium text-emerald-700">
                        with {bestOffer.institution.name} ({bestOffer.rate.toFixed(2)}% p.a.)
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                      Enter a valid deposit amount and tenure (1–120 months) to
                      compare rates.
                    </div>
                  )}
                </div>
              </Card>

              {/* Right Results Column */}
              <div className="min-w-0 space-y-6">
                {/* Best Match Highlight Card */}
                {bestOffer && (
                  <div className="overflow-hidden rounded-2xl border border-emerald-300/70 bg-gradient-to-r from-emerald-50/80 via-white to-white p-5 shadow-sm sm:px-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-4">
                        <BankLogo
                          src={bestOffer.institution.logoPath}
                          name={bestOffer.institution.name}
                          size="lg"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              Best Match
                            </span>
                            <span className="break-words text-xs font-semibold tabular-nums text-emerald-700">
                              {bestOffer.rate.toFixed(2)}% p.a. ·{' '}
                              {formatInr(bestOffer.maturityAmount)} maturity
                            </span>
                          </div>
                          <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
                            {bestOffer.institution.name}
                          </h2>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedOffer(bestOffer)}
                        className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#0b4ef6]/40 hover:text-[#0b4ef6]"
                      >
                        View full breakdown
                      </button>
                    </div>
                  </div>
                )}

                {/* Interest Earned Horizontal Bar Comparison */}
                <Card className="overflow-hidden p-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      Interest earned comparison
                    </h2>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-[#0b4ef6]">
                      Ranked by Highest Maturity Amount
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {offers.map((offer, index) => {
                      const widthPercent = Math.max(
                        12,
                        Math.round((offer.interestEarned / maxInterest) * 100),
                      );
                      const isBest = index === 0;

                      return (
                        <div
                          key={offer.institution.id}
                          className="grid grid-cols-[135px_minmax(0,1fr)_auto] items-center gap-2.5 sm:grid-cols-[200px_minmax(0,1fr)_auto] sm:gap-3"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <BankLogo
                              src={offer.institution.logoPath}
                              name={offer.institution.name}
                              size="sm"
                            />
                            <span className="truncate text-xs font-semibold text-slate-700">
                              {offer.institution.shortName}
                            </span>
                          </div>

                          <div className="h-7 min-w-[40px] overflow-hidden rounded-lg bg-slate-100">
                            <div
                              className={`h-full rounded-lg transition-all duration-300 ${
                                isBest ? 'bg-emerald-600' : 'bg-[#0b4ef6]'
                              }`}
                              style={{ width: `${widthPercent}%` }}
                            />
                          </div>

                          <span className="max-w-[140px] shrink-0 break-all text-right text-xs font-bold tabular-nums text-slate-800 sm:max-w-[180px] sm:text-sm">
                            {formatInr(offer.interestEarned)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {/* Side-by-Side Comparison Table */}
                <Card className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Side-by-side results ({offers.length})
                    </h2>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Ranked by Highest Maturity Amount
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          <th className="px-6 py-3">Rank &amp; Bank</th>
                          <th className="px-4 py-3">Type / Safety</th>
                          <th className="px-4 py-3">Rate</th>
                          <th className="px-4 py-3">Maturity Amount</th>
                          <th className="px-4 py-3">Interest Earned</th>
                          <th className="px-6 py-3 text-right">Slab &amp; Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {offers.map((offer, index) => (
                          <tr
                            key={offer.institution.id}
                            className="transition hover:bg-slate-50/80"
                          >
                            <td className="px-6 py-3.5">
                              <div className="flex items-center gap-3">
                                <span
                                  className={`w-6 text-xs font-bold ${
                                    index === 0
                                      ? 'text-emerald-700'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  #{index + 1}
                                </span>
                                <BankLogo
                                  src={offer.institution.logoPath}
                                  name={offer.institution.name}
                                  size="sm"
                                />
                                <div>
                                  <p className="font-semibold text-slate-900">
                                    {offer.institution.name}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    {INSTITUTION_TYPE_LABELS[offer.institution.type]}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  offer.institution.type === 'NBFC'
                                    ? 'bg-blue-50 text-[#0b4ef6]'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {offer.institution.ratingLabel}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3.5 font-bold tabular-nums text-emerald-700">
                              {offer.rate.toFixed(2)}%
                            </td>

                            <td className="whitespace-nowrap px-4 py-3.5 font-bold tabular-nums text-slate-900">
                              {formatInr(offer.maturityAmount)}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3.5 font-medium tabular-nums text-slate-600">
                              {formatInr(offer.interestEarned)}
                            </td>

                            <td className="px-6 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedOffer(offer)}
                                className="text-xs font-semibold text-[#0b4ef6] hover:underline"
                              >
                                {offer.slabLabel} · Breakdown
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}

        <p className="mt-10 text-center text-xs text-slate-400">
          Indicative retail FD rates (&lt; ₹3 Crore) compiled from public bank
          &amp; NBFC schedules ({BANK_FD_INSTITUTIONS[0].lastUpdated}). Verify
          final rates on the institution&apos;s official website before booking.
        </p>
      </main>

      {/* Full Breakdown Modal */}
      {selectedOffer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedOffer.institution.name} FD breakdown`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm"
          onClick={() => setSelectedOffer(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <BankLogo
                  src={selectedOffer.institution.logoPath}
                  name={selectedOffer.institution.name}
                  size="md"
                />
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {selectedOffer.institution.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {INSTITUTION_TYPE_LABELS[selectedOffer.institution.type]} ·{' '}
                    {selectedOffer.institution.ratingLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                aria-label="Close breakdown"
                className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <dl className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex items-start justify-between gap-4">
                <dt className="shrink-0 text-slate-500">Principal invested</dt>
                <dd className="min-w-0 break-all text-right font-semibold tabular-nums text-slate-900">
                  {formatInr(selectedOffer.principal)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="shrink-0 text-slate-500">Customer category</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {category === 'SENIOR' ? 'Senior Citizen' : 'Regular'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="shrink-0 text-slate-500">Applicable tenure slab</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {selectedOffer.slabLabel} ({durationMonths} months)
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="shrink-0 text-slate-500">Interest rate (quarterly comp.)</dt>
                <dd className="text-right font-bold tabular-nums text-emerald-700">
                  {selectedOffer.rate.toFixed(2)}% p.a.
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="shrink-0 text-slate-500">Estimated interest earned</dt>
                <dd className="min-w-0 break-all text-right font-semibold tabular-nums text-slate-900">
                  {formatInr(selectedOffer.interestEarned)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 border-t border-slate-200 pt-3">
                <dt className="shrink-0 font-bold text-slate-900">Estimated maturity</dt>
                <dd className="min-w-0 break-all text-right text-base font-bold tabular-nums text-emerald-700">
                  {formatInr(selectedOffer.maturityAmount)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex gap-3">
              <a
                href={selectedOffer.institution.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-xl bg-[#0b4ef6] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#0940d1]"
              >
                Visit Official Rate Page
              </a>
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
