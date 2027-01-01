import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFdInstitutions, trackFdComparison } from '../api/fd';
import { AnnouncementBanner } from '../components/AnnouncementBanner';
import {
  CompareColumnItem,
  CompareDrawerModal,
  CompareSelectionBar,
} from '../components/comparisons/CompareDrawerModal';
import { SaveShareWidget } from '../components/comparisons/SaveShareWidget';
import { BankLogo } from '../components/fd/BankLogo';
import { FdLadderSection } from '../components/fd/FdLadderSection';
import { SavingsComparisonSection } from '../components/fd/SavingsComparisonSection';
import { SiteFooter } from '../components/home/SiteFooter';
import { FdGrowthIllustration } from '../components/illustrations/HeaderIllustrations';
import { Card } from '../components/ui/Card';
import { CompareXAvatar } from '../components/ui/CompareXAvatar';
import { CompareXLogo } from '../components/ui/CompareXLogo';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import {
  calculateFdRealReturn,
  explainFdRanking,
} from '../utils/financeCalculators';
import { getUserDisplayName, resolveAvatarConfig } from '../utils/identity';
import {
  BANK_FD_INSTITUTIONS,
  BankFdInstitution,
  CalculatedFdOffer,
  calculateFdOffers,
  calculateFdSplitSuggestion,
  CustomerCategory,
  DICGC_COVERAGE_LIMIT,
  DurationUnit,
  formatInr,
  INSTITUTION_TYPE_LABELS,
  InstitutionType,
} from '../data/fdRates';

type TopTab = 'FD' | 'LOANS' | 'CARDS';
type DepositView = 'ALL' | 'FD_ONLY' | 'SAVINGS_ONLY';

const CATEGORY_OPTIONS = [
  { value: 'REGULAR', label: 'Regular' },
  { value: 'SENIOR', label: 'Senior Citizen' },
] as const;

export function FdComparePage() {
  const { user } = useAuth();

  const [institutions, setInstitutions] =
    useState<BankFdInstitution[]>(BANK_FD_INSTITUTIONS);
  const [activeTopTab, setActiveTopTab] = useState<TopTab>('FD');
  const [depositView, setDepositView] = useState<DepositView>('ALL');
  const [amountInput, setAmountInput] = useState('500000');
  const [durationInput, setDurationInput] = useState('3');
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('YEARS');
  const [category, setCategory] = useState<CustomerCategory>('REGULAR');
  const [typeFilter, setTypeFilter] = useState<InstitutionType | 'ALL'>('ALL');
  const [taxSlabPercent, setTaxSlabPercent] = useState<number>(20);
  const [inflationPercent, setInflationPercent] = useState<number>(6);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<CalculatedFdOffer | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    fetchFdInstitutions()
      .then((res) => {
        if (active && res.totalStoredProducts > 0) {
          setInstitutions(res.institutions);
        }
      })
      .catch(() => {
        // Keep bundled fallback rates if backend is temporarily unreachable.
      });
    return () => {
      active = false;
    };
  }, []);

  const typeFilterOptions = useMemo(
    () =>
      [
        { value: 'ALL', label: `All (${institutions.length})` },
        { value: 'PUBLIC_BANK', label: 'Public' },
        { value: 'PRIVATE_BANK', label: 'Private' },
        { value: 'NBFC', label: 'NBFC' },
      ] as const,
    [institutions.length],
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

  useEffect(() => {
    if (principal <= 0 || durationMonths <= 0) return;
    const timer = window.setTimeout(() => {
      trackFdComparison({ principal, durationMonths, category }).catch(() => {
        // Non-blocking telemetry.
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [principal, durationMonths, category]);

  const offers = useMemo(
    () =>
      calculateFdOffers({
        principal,
        durationMonths,
        category,
        typeFilter,
        institutions,
      }),
    [principal, durationMonths, category, typeFilter, institutions],
  );

  const bestOffer = offers[0] ?? null;
  const maxInterest = bestOffer ? Math.max(bestOffer.interestEarned, 1) : 1;

  const bestRealReturn = useMemo(() => {
    if (!bestOffer || principal <= 0 || durationMonths <= 0) return null;
    return calculateFdRealReturn({
      principal,
      maturityAmount: bestOffer.maturityAmount,
      durationMonths,
      taxSlabPercent,
      inflationPercent,
    });
  }, [bestOffer, principal, durationMonths, taxSlabPercent, inflationPercent]);

  const toggleCompareOffer = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const selectedCompareItems: CompareColumnItem[] = useMemo(
    () =>
      compareIds
        .map((id) => offers.find((o) => o.institution.id === id))
        .filter((o): o is CalculatedFdOffer => Boolean(o))
        .map((offer) => {
          const rr = calculateFdRealReturn({
            principal,
            maturityAmount: offer.maturityAmount,
            durationMonths,
            taxSlabPercent,
            inflationPercent,
          });
          return {
            id: offer.institution.id,
            name: offer.institution.name,
            subtitle: `${offer.slabLabel} · ${offer.institution.ratingLabel}`,
            badge: `Rank #${offer.rank}`,
            metrics: [
              { label: 'Interest Rate', value: `${offer.rate.toFixed(2)}% p.a.` },
              {
                label: 'Gross Maturity',
                value: formatInr(offer.maturityAmount),
                highlight: true,
              },
              { label: 'Interest Earned', value: formatInr(offer.interestEarned) },
              {
                label: `After Tax (${taxSlabPercent}%)`,
                value: `${formatInr(rr.postTaxMaturity)} (${rr.postTaxCagrPercent.toFixed(2)}%)`,
              },
              {
                label: `Real Return (${inflationPercent}% infl.)`,
                value: `${rr.realReturnRatePercent.toFixed(2)}% p.a. (${formatInr(rr.realMaturityValue)})`,
                highlight: rr.beatsInflation,
              },
              {
                label: 'DICGC Insurance',
                value: offer.isDicgcCovered
                  ? `${formatInr(offer.dicgcCoveredAmount)} covered`
                  : 'Not covered (NBFC)',
              },
            ],
          };
        }),
    [compareIds, offers, principal, durationMonths, taxSlabPercent, inflationPercent],
  );

  const hasMaturityAboveLimit = useMemo(
    () =>
      offers.some(
        (offer) => Math.round(offer.maturityAmount) > DICGC_COVERAGE_LIMIT,
      ),
    [offers],
  );

  const splitSuggestion = useMemo(() => {
    if (!hasMaturityAboveLimit) return null;
    return calculateFdSplitSuggestion({
      principal,
      durationMonths,
      category,
      typeFilter,
      institutions,
    });
  }, [hasMaturityAboveLimit, principal, durationMonths, category, typeFilter, institutions]);

  const topTabClass = (tab: TopTab) =>
    `px-4 py-4 text-sm font-medium transition border-b-2 whitespace-nowrap ${
      activeTopTab === tab
        ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
        : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
    }`;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <AnnouncementBanner />
      {/* Top Public Comparison Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-[1340px] items-center justify-between gap-4 px-4 sm:px-6">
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
              Compare FD Rates Free
            </button>
            <Link to="/loans" className={topTabClass('LOANS')}>
              Loans &amp; EMI
            </Link>
            <Link to="/cards" className={topTabClass('CARDS')}>
              Credit Cards
            </Link>
          </nav>

          <div className="flex items-center gap-3 py-2.5">
            <ThemeToggle />
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <CompareXAvatar
                  config={resolveAvatarConfig(user)}
                  size="sm"
                  label={`${getUserDisplayName(user)} avatar`}
                />
                <span className="max-w-[120px] truncate">
                  {getUserDisplayName(user)}
                </span>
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
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 md:hidden dark:border-slate-800"
        >
          <button
            type="button"
            onClick={() => setActiveTopTab('FD')}
            className={topTabClass('FD')}
          >
            FD Rates
          </button>
          <Link to="/loans" className={topTabClass('LOANS')}>
            Loans &amp; EMI
          </Link>
          <Link to="/cards" className={topTabClass('CARDS')}>
            Credit Cards
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-[1340px] px-4 py-8 sm:px-6 lg:py-10">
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
            {/* Page Heading with Nano Banana Illustration */}
            <div className="mb-7 overflow-hidden rounded-[22px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-7">
              <div className="grid items-center gap-6 md:grid-cols-[1fr_210px]">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0b4ef6]">
                    Fixed Deposits &amp; Savings
                  </p>
                  <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-[2.15rem]">
                    Compare FD &amp; savings returns
                  </h1>
                  <p className="mt-1.5 max-w-2xl text-sm text-slate-500 sm:text-base">
                    Estimate quarterly FD maturity values across{' '}
                    {BANK_FD_INSTITUTIONS.length} banks &amp; NBFCs and compare
                    them side by side with bank savings account rates.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {(
                      [
                        { value: 'ALL', label: 'FD + Savings Rates' },
                        { value: 'FD_ONLY', label: 'Fixed Deposits Only' },
                        { value: 'SAVINGS_ONLY', label: 'Savings Accounts Only' },
                      ] as const
                    ).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setDepositView(option.value)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          depositView === option.value
                            ? 'bg-[#0b4ef6] text-white shadow-sm'
                            : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="group mx-auto hidden w-48 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50 p-1 md:block">
                  <FdGrowthIllustration className="h-auto w-full" />
                </div>
              </div>
            </div>

            {/* Main 2-Column Layout */}
            <div className="grid items-start gap-5 lg:grid-cols-[305px_minmax(0,1fr)]">
              {/* Left Deposit Input Card */}
              <Card className="min-w-0 overflow-hidden p-5 lg:sticky lg:top-24">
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
                    options={typeFilterOptions}
                    value={typeFilter}
                    onChange={setTypeFilter}
                  />

                  {/* Tax Slab & Inflation for Real Return */}
                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Income tax slab (Real return)
                      </p>
                      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                        {[0, 5, 20, 30].map((slab) => (
                          <button
                            key={slab}
                            type="button"
                            onClick={() => setTaxSlabPercent(slab)}
                            className={`rounded-lg border py-1 text-xs font-semibold transition ${
                              taxSlabPercent === slab
                                ? 'border-[#0b4ef6] bg-[#0b4ef6] text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {slab}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor="fd-inflation-rate"
                          className="font-semibold text-slate-700"
                        >
                          Inflation rate
                        </label>
                        <span className="font-bold tabular-nums text-[#0b4ef6]">
                          {inflationPercent}% p.a.
                        </span>
                      </div>
                      <input
                        id="fd-inflation-rate"
                        type="range"
                        min={0}
                        max={12}
                        step={0.5}
                        value={inflationPercent}
                        onChange={(e) => setInflationPercent(Number(e.target.value))}
                        className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#0b4ef6]"
                      />
                    </div>
                  </div>

                  {/* Validation guidance if inputs are incomplete */}
                  {!bestOffer && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                      Enter a valid deposit amount and tenure (1–120 months) to
                      compare rates.
                    </div>
                  )}
                </div>
              </Card>

              {/* Right Results Column */}
              <div className="min-w-0 space-y-6">
                {depositView !== 'SAVINGS_ONLY' && (
                  <>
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
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            <span className="font-semibold text-slate-800">
                              Why is this ranked #1?{' '}
                            </span>
                            {explainFdRanking(bestOffer, offers)}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                            {bestOffer.isDicgcCovered ? (
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold tabular-nums ${
                                  bestOffer.dicgcAmountAboveLimit > 0
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                DICGC covered: {formatInr(bestOffer.dicgcCoveredAmount)}{' '}
                                · Above limit: {formatInr(bestOffer.dicgcAmountAboveLimit)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
                                Not covered by DICGC
                              </span>
                            )}
                          </div>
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

                {/* DICGC Safety Check & Multi-Bank Split Suggestion */}
                {offers.length > 0 && (
                  <Card className="overflow-hidden p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0b4ef6]">
                          FD Safety Check
                        </p>
                        <h2 className="mt-0.5 text-base font-bold text-slate-900">
                          DICGC Deposit Insurance (Up to {formatInr(DICGC_COVERAGE_LIMIT)} per bank)
                        </h2>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          hasMaturityAboveLimit
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {hasMaturityAboveLimit
                          ? 'Maturity exceeds ₹5,00,000'
                          : 'Banks within ₹5,00,000 limit'}
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      DICGC insures up to {formatInr(DICGC_COVERAGE_LIMIT)} per depositor per bank
                      (principal + interest combined). NBFC FDs are{' '}
                      <span className="font-semibold text-rose-700">
                        not covered by DICGC
                      </span>
                      .
                    </p>

                    <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Note:</span>{' '}
                      Other deposits held at the same bank (savings, recurring, or
                      existing FDs in the same ownership capacity) count toward the
                      same {formatInr(DICGC_COVERAGE_LIMIT)} limit.
                    </div>

                    {splitSuggestion && splitSuggestion.allocations.length > 0 && (
                      <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/40 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-900">
                            {splitSuggestion.allocations.length >= 2
                              ? `Suggested split across ${splitSuggestion.allocations.length} DICGC-insured banks`
                              : 'Suggested safe DICGC bank placement'}
                          </h3>
                          <span className="text-xs font-semibold text-amber-800">
                            Each maturity stays within {formatInr(DICGC_COVERAGE_LIMIT)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {splitSuggestion.allocations.length >= 2
                            ? `Spread ${formatInr(splitSuggestion.totalAllocatedPrincipal)} across the top DICGC-insured banks below so both principal and interest remain under ₹5,00,000 per bank.`
                            : 'While the NBFC maturity exceeds ₹5,00,000 and is not covered by DICGC, placing this deposit in 1 top DICGC-insured bank keeps its maturity within the ₹5,00,000 limit.'}
                        </p>

                        <div className="mt-3 space-y-2.5">
                          {splitSuggestion.allocations.map((item, idx) => (
                            <div
                              key={item.institution.id}
                              className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="text-xs font-bold text-slate-400">
                                  #{idx + 1}
                                </span>
                                <BankLogo
                                  src={item.institution.logoPath}
                                  name={item.institution.name}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-slate-900">
                                    {item.institution.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {item.rate.toFixed(2)}% p.a. · {item.slabLabel}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums sm:justify-end">
                                <div>
                                  <span className="text-slate-400">Deposit: </span>
                                  <span className="font-bold text-slate-900">
                                    {formatInr(item.allocatedPrincipal)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-400">Maturity: </span>
                                  <span className="font-bold text-emerald-700">
                                    {formatInr(item.projectedMaturity)}
                                  </span>
                                </div>
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  100% Covered
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 pt-2.5 text-xs">
                          <span className="font-semibold text-slate-700">
                            Covered across {splitSuggestion.allocations.length}{' '}
                            bank{splitSuggestion.allocations.length === 1 ? '' : 's'}:{' '}
                            <span className="tabular-nums text-slate-900">
                              {formatInr(splitSuggestion.totalAllocatedPrincipal)}
                            </span>
                          </span>
                          <span className="font-bold tabular-nums text-emerald-700">
                            Combined maturity:{' '}
                            {formatInr(splitSuggestion.totalProjectedMaturity)}
                          </span>
                        </div>

                        {splitSuggestion.exceedsAvailableCapacity && (
                          <p className="mt-2 rounded-lg bg-amber-100/70 px-3 py-2 text-xs text-amber-900">
                            Remaining{' '}
                            <span className="font-bold tabular-nums">
                              {formatInr(splitSuggestion.unallocatedPrincipal)}
                            </span>{' '}
                            exceeds the ₹5,00,000-per-bank maturity cap of the{' '}
                            {splitSuggestion.allocations.length} DICGC-insured banks
                            in this filter. Consider spreading the remainder across
                            additional banks or separate family/joint accounts.
                          </p>
                        )}
                      </div>
                    )}
                  </Card>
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
                    {offers.map((offer) => {
                      const widthPercent = Math.max(
                        12,
                        Math.round((offer.interestEarned / maxInterest) * 100),
                      );
                      const isBest = offer.rank === 1;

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

                {/* Best Estimated Maturity & Real Return below Interest Graph */}
                {bestOffer && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="overflow-hidden rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-5 shadow-sm">
                      <p className="text-xs font-semibold text-emerald-700">
                        Best estimated maturity
                      </p>
                      <p className="mt-1.5 break-all text-2xl font-bold tracking-tight tabular-nums text-emerald-900 sm:text-[1.75rem]">
                        {formatInr(bestOffer.maturityAmount)}
                      </p>
                      <p className="mt-1 break-words text-xs font-medium text-emerald-700">
                        with {bestOffer.institution.name} ({bestOffer.rate.toFixed(2)}% p.a. · +{formatInr(bestOffer.interestEarned)} interest)
                      </p>
                    </div>

                    {bestRealReturn && (
                      <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-blue-50/70 p-5 shadow-sm">
                        <p className="text-xs font-semibold text-[#0b4ef6]">
                          Real return (after {taxSlabPercent}% tax &amp; {inflationPercent}% inflation)
                        </p>
                        <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-[1.75rem]">
                          {bestRealReturn.realReturnRatePercent >= 0 ? '+' : ''}
                          {bestRealReturn.realReturnRatePercent.toFixed(2)}% p.a.
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          Purchasing power:{' '}
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatInr(bestRealReturn.realMaturityValue)}
                          </span>{' '}
                          (Post-tax: {formatInr(bestRealReturn.postTaxMaturity)})
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Side-by-Side Comparison Table */}
                <Card className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Side-by-side results ({offers.length})
                    </h2>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Ranked by Highest Maturity Amount
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[660px] text-left">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          <th className="py-2.5 pl-4 pr-2.5">Rank &amp; Bank</th>
                          <th className="px-2.5 py-2.5">Rate</th>
                          <th className="px-2.5 py-2.5">Maturity Amount</th>
                          <th className="px-2.5 py-2.5">DICGC Coverage</th>
                          <th className="py-2.5 pl-2.5 pr-4 text-right">Slab &amp; Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {offers.map((offer) => {
                          const realMetric = calculateFdRealReturn({
                            principal,
                            maturityAmount: offer.maturityAmount,
                            durationMonths,
                            taxSlabPercent,
                            inflationPercent,
                          });
                          const isSelectedCompare = compareIds.includes(
                            offer.institution.id,
                          );
                          return (
                          <tr
                            key={offer.institution.id}
                            className="transition hover:bg-slate-50/80"
                          >
                            <td className="py-3 pl-4 pr-2.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-5 shrink-0 text-xs font-bold ${
                                    offer.rank === 1
                                      ? 'text-emerald-700'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  #{offer.rank}
                                </span>
                                <BankLogo
                                  src={offer.institution.logoPath}
                                  name={offer.institution.name}
                                  size="sm"
                                />
                                <div className="min-w-[145px] sm:min-w-0">
                                  <p className="font-semibold leading-snug text-slate-900">
                                    {offer.institution.name}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 whitespace-nowrap text-[11px]">
                                    <span className="text-slate-400">
                                      {INSTITUTION_TYPE_LABELS[offer.institution.type]}
                                    </span>
                                    <span className="text-slate-300">·</span>
                                    <span
                                      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        offer.institution.type === 'NBFC'
                                          ? 'bg-blue-50 text-[#0b4ef6]'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {offer.institution.ratingLabel}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-2.5 py-3">
                              <p className="font-bold tabular-nums text-emerald-700">
                                {offer.rate.toFixed(2)}%
                              </p>
                              <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                                Real {realMetric.realReturnRatePercent >= 0 ? '+' : ''}
                                {realMetric.realReturnRatePercent.toFixed(1)}%
                              </p>
                            </td>

                            <td className="whitespace-nowrap px-2.5 py-3">
                              <p className="font-bold tabular-nums text-slate-900">
                                {formatInr(offer.maturityAmount)}
                              </p>
                              <p className="mt-0.5 text-[11px] font-medium tabular-nums text-slate-500">
                                +{formatInr(offer.interestEarned)} · Post-tax{' '}
                                {formatInr(realMetric.postTaxMaturity)}
                              </p>
                            </td>

                            <td className="px-2.5 py-3">
                              {offer.isDicgcCovered ? (
                                <div className="space-y-0.5 whitespace-nowrap text-xs tabular-nums">
                                  <p className="font-semibold text-emerald-700">
                                    Covered: {formatInr(offer.dicgcCoveredAmount)}
                                  </p>
                                  <p
                                    className={
                                      offer.dicgcAmountAboveLimit > 0
                                        ? 'font-semibold text-amber-700'
                                        : 'text-slate-400'
                                    }
                                  >
                                    Above limit: {formatInr(offer.dicgcAmountAboveLimit)}
                                  </p>
                                </div>
                              ) : (
                                <span className="inline-flex whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                  Not covered by DICGC
                                </span>
                              )}
                            </td>

                            <td className="py-3 pl-2.5 pr-4 text-right">
                              <div className="flex flex-col items-end gap-0.5">
                                <span className="whitespace-nowrap text-xs font-medium text-slate-500">
                                  {offer.slabLabel}
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    aria-pressed={isSelectedCompare}
                                    onClick={() =>
                                      toggleCompareOffer(offer.institution.id)
                                    }
                                    className={`whitespace-nowrap text-[11px] font-semibold ${
                                      isSelectedCompare
                                        ? 'text-emerald-700 underline'
                                        : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                  >
                                    {isSelectedCompare ? 'Selected' : '+ Compare'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOffer(offer)}
                                    className="whitespace-nowrap text-xs font-semibold text-[#0b4ef6] hover:underline"
                                  >
                                    Breakdown
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>

                <SaveShareWidget
                  tool="FD"
                  defaultTitle={`FD ${formatInr(principal)} · ${durationMonths}m (${category})`}
                  inputSummary={{
                    Principal: formatInr(principal),
                    Duration: `${durationMonths} months`,
                    Category: category,
                    TaxSlab: `${taxSlabPercent}%`,
                    Inflation: `${inflationPercent}%`,
                  }}
                  resultSummary={offers.slice(0, 6).map((o) => ({
                    Rank: `#${o.rank}`,
                    Institution: o.institution.name,
                    Rate: `${o.rate.toFixed(2)}%`,
                    Maturity: formatInr(o.maturityAmount),
                    DICGC: o.isDicgcCovered
                      ? `${formatInr(o.dicgcCoveredAmount)} covered`
                      : 'Not covered',
                  }))}
                />

                <FdLadderSection
                  principal={principal}
                  institutions={institutions}
                  category={category}
                />
                  </>
                )}

                {depositView !== 'FD_ONLY' && (
                  <SavingsComparisonSection
                    principal={principal}
                    durationMonths={durationMonths}
                    typeFilter={typeFilter}
                    bestFdOffer={bestOffer}
                    category={category}
                    taxSlabPercent={taxSlabPercent}
                  />
                )}
              </div>
            </div>
          </>
        )}

        <div className="mt-10">
          <SiteFooter
            disclaimer={`Indicative retail FD and savings rates compiled from public bank & NBFC schedules (${
              institutions[0]?.lastUpdated ?? BANK_FD_INSTITUTIONS[0].lastUpdated
            }). Verify final rates on the institution's official website before booking.`}
          />
        </div>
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
              {selectedOffer.isDicgcCovered ? (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-slate-500">
                      DICGC covered (up to ₹5L)
                    </dt>
                    <dd className="min-w-0 break-all text-right font-semibold tabular-nums text-emerald-700">
                      {formatInr(selectedOffer.dicgcCoveredAmount)}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-slate-500">
                      Amount above DICGC limit
                    </dt>
                    <dd
                      className={`min-w-0 break-all text-right font-semibold tabular-nums ${
                        selectedOffer.dicgcAmountAboveLimit > 0
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {formatInr(selectedOffer.dicgcAmountAboveLimit)}
                    </dd>
                  </div>
                </>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-slate-500">DICGC insurance</dt>
                  <dd className="text-right font-semibold text-rose-700">
                    Not covered by DICGC
                  </dd>
                </div>
              )}
              <p className="border-t border-slate-200/80 pt-2.5 text-[11px] leading-relaxed text-slate-500">
                {explainFdRanking(selectedOffer, offers)} After {taxSlabPercent}% tax &amp;{' '}
                {inflationPercent}% inflation:{' '}
                <strong className="text-slate-700">
                  {calculateFdRealReturn({
                    principal,
                    maturityAmount: selectedOffer.maturityAmount,
                    durationMonths,
                    taxSlabPercent,
                    inflationPercent,
                  }).realReturnRatePercent.toFixed(2)}% p.a. real return
                </strong>
                .
              </p>
              <p className="border-t border-slate-200/80 pt-2.5 text-[11px] leading-relaxed text-slate-500">
                DICGC covers up to ₹5,00,000 per depositor per bank (principal +
                interest). Other deposits held at the same bank count toward the
                same limit.
              </p>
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

      <CompareSelectionBar
        selectedItems={selectedCompareItems}
        onClear={() => setCompareIds([])}
        onOpenCompare={() => setCompareModalOpen(true)}
      />

      <CompareDrawerModal
        open={compareModalOpen}
        title="FD Banks Side-by-Side Compare"
        items={selectedCompareItems}
        onRemoveItem={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onClose={() => setCompareModalOpen(false)}
      />
    </div>
  );
}
