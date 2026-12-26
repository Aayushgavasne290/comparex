import { Link } from 'react-router-dom';
import { NotFoundPathIllustration } from '../components/illustrations/FlowStateIllustrations';
import { CompareXLogo } from '../components/ui/CompareXLogo';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/dashboard" className="focus:outline-none">
            <CompareXLogo theme="light" size="md" />
          </Link>
          <Link
            to="/dashboard"
            className="rounded-xl bg-[#155eef] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
        <div className="overflow-hidden rounded-[24px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-10">
          <div className="mx-auto max-w-lg">
            <NotFoundPathIllustration className="h-auto w-full" />
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
            404 &middot; Route Not Found
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Looks like this path took a detour
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            The page you tried to open does not exist or moved. Jump back to
            CompareX tools below.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl bg-[#155eef] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
            >
              Go to Home
            </Link>
            <Link
              to="/fd-compare"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              FD Comparison
            </Link>
            <Link
              to="/loans"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Loans &amp; EMI
            </Link>
            <Link
              to="/cards"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Credit Cards
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
