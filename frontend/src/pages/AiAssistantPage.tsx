import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { CompareXLogo } from '../components/ui/CompareXLogo';

const PLANNED_CAPABILITIES = [
  {
    title: 'Loan & EMI explanations',
    description:
      'Break down interest vs principal, prepayment savings, and processing fee tradeoffs in plain language.',
  },
  {
    title: 'Credit card reward matching',
    description:
      'Analyze your monthly dining, fuel, shopping, and travel mix against annual fees and cashback caps.',
  },
  {
    title: 'CIBIL-aware guidance',
    description:
      'Suggest realistic lender tiers and practical steps to improve approval odds using your saved CIBIL score.',
  },
] as const;

export function AiAssistantPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="relative overflow-hidden rounded-[24px] bg-[#0f172a] p-6 text-white shadow-xl sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#2563eb]/25 blur-3xl"
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CompareXLogo theme="dark" size="md" />
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
                <span className="h-2 w-2 rounded-full bg-blue-400" />
                Open-Source AI · Coming Soon
              </span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              CompareX AI Assistant
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              We are reserving this space for an open-source AI model integration
              that answers questions using your live FD, Loan, and Credit Card
              comparisons.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-3">
              {PLANNED_CAPABILITIES.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <h2 className="text-sm font-semibold text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/loans"
                className="inline-flex items-center justify-center rounded-xl bg-[#155eef] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0940d1]"
              >
                Explore Loans &amp; EMI
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
