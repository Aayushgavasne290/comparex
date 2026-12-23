import { useState } from 'react';
import { HomeRateUpdateItem } from '../../api/home';
import { getBankInitials, getBankLogoPath } from '../../utils/bankLogos';

interface LowerSectionProps {
  updates: HomeRateUpdateItem[];
  loading: boolean;
}

const STEPS = [
  {
    number: '01',
    title: 'Enter your needs',
    description: 'Add an amount, tenure, or spending style.',
    image: '/images/step-needs.jpg',
    imageAlt: 'Sliders and rupee coins representing deposit and loan inputs',
  },
  {
    number: '02',
    title: 'Compare clearly',
    description: 'See rates, fees, and returns side by side.',
    image: '/images/step-compare.jpg',
    imageAlt: 'Side-by-side comparison bar charts',
  },
  {
    number: '03',
    title: 'Choose confidently',
    description: 'Pick the option that fits your goals.',
    image: '/images/step-choose.jpg',
    imageAlt: 'Verified document with green checkmark',
  },
] as const;

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Updated';
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

function getUpdatePill(item: HomeRateUpdateItem): {
  label: string;
  toneClass: string;
} {
  if (item.changePercent !== null && !Number.isNaN(item.changePercent)) {
    const isNegative = item.changePercent < 0;
    const sign = item.changePercent > 0 ? '+' : '';
    return {
      label: `${sign}${item.changePercent.toFixed(2)}%`,
      toneClass: isNegative
        ? 'bg-rose-50 text-rose-700'
        : 'bg-emerald-50 text-emerald-700',
    };
  }

  if (item.rate !== null && !Number.isNaN(item.rate)) {
    return {
      label: `${item.rate.toFixed(2)}%`,
      toneClass: 'bg-emerald-50 text-emerald-700',
    };
  }

  return {
    label: `Updated · ${formatShortDate(item.updatedAt)}`,
    toneClass: 'bg-emerald-50 text-emerald-700',
  };
}

export function LowerSection({ updates, loading }: LowerSectionProps) {
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const visibleUpdates = updates.slice(0, 4);

  return (
    <section
      aria-label="How CompareX works and recent rate updates"
      className="grid gap-6 lg:grid-cols-[1.55fr_1fr]"
    >
      <div className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white p-1 shadow-sm">
            <img
              src="/comparex-mark.png"
              alt="CompareX logo"
              className="h-full w-full object-contain"
            />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            How CompareX works
          </h2>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="flex flex-col rounded-2xl border border-slate-100 bg-slate-50/50 p-4"
            >
              <div className="mb-3.5 overflow-hidden rounded-xl border border-slate-200/70 bg-[#f8fafc]">
                <img
                  src={step.image}
                  alt={step.imageAlt}
                  loading="lazy"
                  className="h-24 w-full object-contain p-1.5"
                />
              </div>
              <p className="text-xs font-bold tracking-wider text-[#155eef]">
                {step.number}
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-7">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Recent rate updates
        </h2>

        {loading ? (
          <div className="mt-5 space-y-4" aria-label="Loading recent updates">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-100" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-28 rounded bg-slate-100" />
                    <div className="h-3 w-20 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="h-6 w-14 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        ) : visibleUpdates.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-500">
            No recent rate updates available yet.
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-slate-100">
            {visibleUpdates.map((item) => {
              const logoPath = getBankLogoPath(item.bankName);
              const pill = getUpdatePill(item);

              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm">
                      {logoPath && !failedLogos[item.id] ? (
                        <img
                          src={logoPath}
                          alt={`${item.bankName} logo`}
                          loading="lazy"
                          onError={() =>
                            setFailedLogos((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="text-xs font-bold text-slate-700">
                          {getBankInitials(item.bankName)}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.bankName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {item.productLine} · {formatShortDate(item.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${pill.toneClass}`}
                  >
                    {pill.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
