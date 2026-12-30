import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  fetchSharedComparison,
  SharedComparisonPublic,
} from '../api/comparisons';
import { Card } from '../components/ui/Card';
import { CompareXLogo } from '../components/ui/CompareXLogo';

const TOOL_LABELS: Record<SharedComparisonPublic['tool'], string> = {
  FD: 'Fixed Deposit Comparison',
  LOANS: 'Loans & EMI Comparison',
  CARDS: 'Credit Card Comparison',
};

const TOOL_ROUTES: Record<SharedComparisonPublic['tool'], string> = {
  FD: '/fd-compare',
  LOANS: '/loans',
  CARDS: '/cards',
};

export function SharedComparisonPage() {
  const { shareToken = '' } = useParams<{ shareToken: string }>();
  const [data, setData] = useState<SharedComparisonPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchSharedComparison(shareToken)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) {
          setData(null);
          setError('Shared comparison snapshot was not found or may have expired.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareToken]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/fd-compare">
            <CompareXLogo theme="light" size="sm" />
          </Link>
          <Link
            to="/dashboard"
            className="rounded-xl bg-[#155eef] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
          >
            Open CompareX
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {loading ? (
          <div className="space-y-4">
            <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          </div>
        ) : error || !data ? (
          <Card className="p-8 text-center">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Comparison snapshot unavailable
            </h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                to="/fd-compare"
                className="rounded-xl bg-[#155eef] px-4 py-2 text-xs font-semibold text-white"
              >
                Compare FD Rates
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Sign In
              </Link>
            </div>
          </Card>
        ) : (
          <>
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#155eef]">
                    {TOOL_LABELS[data.tool]}
                  </span>
                  <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {data.title}
                  </h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Shared{' '}
                    {data.authorDisplayName
                      ? `by ${data.authorDisplayName} `
                      : ''}
                    on{' '}
                    {new Date(data.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <Link
                  to={TOOL_ROUTES[data.tool]}
                  className="rounded-xl bg-[#155eef] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0940d1]"
                >
                  Run Live Comparison &rarr;
                </Link>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-4 dark:bg-slate-800/80">
                {Object.entries(data.inputSummary).map(([key, val]) => (
                  <div key={key}>
                    <p className="text-[11px] font-medium capitalize text-slate-500">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {String(val ?? '—')}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Saved Results Snapshot ({data.resultSummary.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800">
                      {Object.keys(data.resultSummary[0] ?? {}).map((col) => (
                        <th key={col} className="px-5 py-3">
                          {col.replace(/([A-Z])/g, ' $1')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                    {data.resultSummary.map((row, idx) => (
                      <tr key={idx}>
                        {Object.values(row).map((val, colIdx) => (
                          <td
                            key={colIdx}
                            className="px-5 py-3.5 font-medium text-slate-800 dark:text-slate-200"
                          >
                            {String(val ?? '—')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
