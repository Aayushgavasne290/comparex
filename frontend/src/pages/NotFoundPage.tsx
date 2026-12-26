import { Link } from 'react-router-dom';
import { NotFoundPathIllustration } from '../components/illustrations/FlowStateIllustrations';

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-10 text-center text-slate-900">
      <div className="w-full max-w-xl rounded-[24px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto max-w-md">
          <NotFoundPathIllustration className="h-auto w-full" />
        </div>
        <p className="mt-2 text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
          404
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Page not found
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
          The page you requested does not exist or is unavailable.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
