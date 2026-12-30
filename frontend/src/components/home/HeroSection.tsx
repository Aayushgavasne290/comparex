import { Link } from 'react-router-dom';
import { HomeHighlights } from '../../api/home';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { AvatarConfig, PersonaId } from '../../types/auth';
import { getPersonaOption } from '../../utils/identity';
import { HeroDashboardIllustration } from '../illustrations/HeaderIllustrations';
import { CompareXAvatar } from '../ui/CompareXAvatar';
import { CountUpNumber } from '../ui/CountUpNumber';

interface HeroSectionProps {
  displayName: string;
  persona?: PersonaId | null;
  avatarConfig: AvatarConfig;
  highlights: HomeHighlights | null;
  loading: boolean;
}

function formatUpdatedBadge(
  verifiedIsoDate: string | null | undefined,
  loading: boolean,
): string {
  if (loading) {
    return 'Checking latest rates...';
  }
  if (!verifiedIsoDate) {
    return 'Sample data';
  }

  const parsed = new Date(verifiedIsoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Sample data';
  }

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfParsed = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfParsed) / 86400000);

  if (diffDays === 0) {
    return 'Rates verified today';
  }
  if (diffDays === 1) {
    return 'Rates verified yesterday';
  }

  const formatted = parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `Rates verified ${formatted}`;
}

function formatStatRate(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return `${value.toFixed(2)}%`;
}

export function HeroSection({
  displayName,
  persona,
  avatarConfig,
  highlights,
  loading,
}: HeroSectionProps) {
  const { siteConfig } = useSiteConfig();
  const personaOption = getPersonaOption(persona);
  const customVerifiedText =
    siteConfig.content.ratesUpdatedLabel?.trim() ||
    highlights?.lastVerifiedText?.trim() ||
    null;
  const badgeText =
    !loading && customVerifiedText
      ? customVerifiedText
      : formatUpdatedBadge(highlights?.latestVerifiedAt ?? null, loading);
  const isVerified = Boolean(
    customVerifiedText || highlights?.latestVerifiedAt,
  );
  const heroHeading = siteConfig.content.heroHeading?.trim() || null;
  const heroSubtext =
    siteConfig.content.heroSubtext?.trim() ||
    "Compare today's best financial products and make every rupee work harder for you.";
  const badgeContainerClass = loading
    ? 'border-slate-400/20 bg-slate-500/15 text-slate-200'
    : isVerified
      ? 'border-emerald-400/20 bg-emerald-500/15 text-emerald-300'
      : 'border-amber-400/25 bg-amber-500/15 text-amber-200';
  const badgeDotClass = loading
    ? 'bg-slate-400'
    : isVerified
      ? 'bg-emerald-400'
      : 'bg-amber-400';

  const stats: Array<{ label: string; value: number | null | undefined; formatted: string }> = [
    {
      label: 'Best FD',
      value: highlights?.bestFdRate,
      formatted: formatStatRate(highlights?.bestFdRate),
    },
    {
      label: 'Home loan',
      value: highlights?.lowestHomeLoanRate,
      formatted: formatStatRate(highlights?.lowestHomeLoanRate),
    },
    {
      label: 'Cashback',
      value: highlights?.bestCashbackRate,
      formatted: formatStatRate(highlights?.bestCashbackRate),
    },
  ];

  return (
    <section
      aria-label="Welcome summary"
      className="relative overflow-hidden rounded-[24px] bg-[#0f172a] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8 lg:p-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2563eb]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl"
      />

      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.2fr_0.95fr]">
        <div className="min-w-0">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium ${badgeContainerClass}`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${badgeDotClass}`}
            />
            <span>{badgeText}</span>
          </div>

          <div className="mt-6 flex items-center gap-4 sm:gap-5">
            <CompareXAvatar
              config={avatarConfig}
              size="lg"
              shape="rounded"
              label={`${displayName} profile avatar`}
              className="ring-2 ring-white/15 shadow-lg"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {personaOption && (
                  <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-blue-200">
                    {personaOption.label}
                  </span>
                )}
                <Link
                  to="/profile"
                  className="text-[11px] font-medium text-slate-300 underline-offset-2 transition hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  Edit identity
                </Link>
              </div>
              <h1 className="mt-1 text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[2.65rem]">
                {heroHeading || 'Welcome back,'}
                <span
                  title={displayName}
                  className="mt-0.5 block truncate text-[#60a5fa]"
                >
                  {displayName}
                </span>
              </h1>
            </div>
          </div>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {heroSubtext}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {[
              'Quarterly FD compounding',
              'Total borrowing cost EMI',
              'Net card rewards',
            ].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <div className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0f172a]/70 p-1 shadow-inner">
            <HeroDashboardIllustration className="h-44 w-full rounded-xl object-contain sm:h-52" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2.5 backdrop-blur-sm sm:px-3.5 sm:py-3"
              >
                <p className="text-xs font-medium text-slate-400">
                  {stat.label}
                </p>
                {loading ? (
                  <div
                    aria-label={`Loading ${stat.label}`}
                    className="mt-1.5 h-6 w-14 animate-pulse rounded bg-white/15"
                  />
                ) : (
                  <p className="mt-1 text-base font-bold tabular-nums text-white sm:text-lg">
                    {stat.value !== null &&
                    stat.value !== undefined &&
                    !Number.isNaN(stat.value) ? (
                      <CountUpNumber
                        value={stat.value}
                        decimals={2}
                        suffix="%"
                      />
                    ) : (
                      stat.formatted
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
