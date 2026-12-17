import { ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from './ui/Alert';

type AuthTab = 'login' | 'register';

interface AuthLayoutProps {
  activeTab: AuthTab;
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

const FEATURES = [
  {
    number: '01',
    title: 'Compare with confidence',
    description: 'Review rates and benefits side by side.',
  },
  {
    number: '02',
    title: 'Find the right fit',
    description: 'Smart choices tailored to your financial goals.',
  },
  {
    number: '03',
    title: 'Simple and transparent',
    description: 'Clear details with no hidden surprises.',
  },
] as const;

export function AuthLayout({
  activeTab,
  eyebrow,
  title,
  subtitle,
  children,
}: AuthLayoutProps) {
  const [showFdNotice, setShowFdNotice] = useState(false);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Hero Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0a1428] px-10 py-10 text-white lg:flex xl:px-16 xl:py-12">
        {/* Subtle dark architectural silhouette backdrop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 900"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        >
          <defs>
            <linearGradient id="towerGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#0a1428" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <polygon points="480,900 570,120 710,900" fill="url(#towerGrad)" />
          <polygon points="160,900 280,260 440,900" fill="url(#towerGrad)" />
          <polygon points="620,900 720,300 800,900" fill="url(#towerGrad)" />
          <line
            x1="570"
            y1="120"
            x2="570"
            y2="900"
            stroke="#60a5fa"
            strokeOpacity="0.18"
            strokeWidth="1.5"
          />
          <line
            x1="280"
            y1="260"
            x2="280"
            y2="900"
            stroke="#60a5fa"
            strokeOpacity="0.12"
            strokeWidth="1"
          />
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0b1730]/95 via-[#0e1d38]/85 to-[#071020]/95"
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between">
          <div>
            {/* Brand Logo */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0b4ef6] shadow-sm">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M17 3l4 4-4 4" />
                  <path d="M21 7H9" />
                  <path d="M7 21l-4-4 4-4" />
                  <path d="M3 17h12" />
                </svg>
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                CompareX
              </span>
            </div>

            {/* Eyebrow Badge */}
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-blue-200">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              Smarter Financial Decisions
            </div>

            {/* Headline */}
            <h1 className="mt-7 max-w-lg text-4xl font-bold leading-[1.12] tracking-tight text-white xl:text-[2.75rem]">
              Compare Fixed Deposits, Loans, and Credit Cards in one place
            </h1>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-300/90 sm:text-base">
              Make confident financial choices with clear, unbiased comparisons
              built around what matters to you.
            </p>

            {/* Numbered Feature List */}
            <ul className="mt-10 space-y-5">
              {FEATURES.map((feature) => (
                <li key={feature.number} className="flex items-start gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-slate-200">
                    {feature.number}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {feature.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {feature.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="pt-8 text-xs text-slate-400/80">
            © 2026 CompareX. Compare smarter. Choose better.
          </p>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="flex flex-col justify-center bg-[#fafbfc] px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[440px]">
          {/* Compact mobile brand header */}
          <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0b4ef6] text-white shadow-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M17 3l4 4-4 4" />
                <path d="M21 7H9" />
                <path d="M7 21l-4-4 4-4" />
                <path d="M3 17h12" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              CompareX
            </span>
          </div>

          {/* Top Sign In / Create Account Tab Switcher */}
          <nav
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200/70 bg-slate-100/90 p-1"
          >
            <Link
              to="/login"
              className={`rounded-lg py-2 text-center text-sm transition ${
                activeTab === 'login'
                  ? 'bg-white font-semibold text-slate-900 shadow-sm'
                  : 'font-medium text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className={`rounded-lg py-2 text-center text-sm transition ${
                activeTab === 'register'
                  ? 'bg-white font-semibold text-slate-900 shadow-sm'
                  : 'font-medium text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </Link>
          </nav>

          {/* Green Guest FD Comparison Pill */}
          <button
            type="button"
            onClick={() => setShowFdNotice((prev) => !prev)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            >
              <path d="M3 22h18" />
              <path d="M6 18v-7" />
              <path d="M10 18v-7" />
              <path d="M14 18v-7" />
              <path d="M18 18v-7" />
              <polygon points="12 2 20 7 4 7" />
            </svg>
            <span>Compare FD Rates Free (No Login Required)</span>
          </button>

          {showFdNotice && (
            <Alert variant="info" className="mt-3">
              Guest FD rate comparison will be added in an upcoming step. Sign
              in or create an account to preview your dashboard.
            </Alert>
          )}

          {/* Form Heading */}
          <div className="mt-7 mb-6">
            <p className="text-xs font-semibold text-[#0b4ef6]">{eyebrow}</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.65rem]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}
