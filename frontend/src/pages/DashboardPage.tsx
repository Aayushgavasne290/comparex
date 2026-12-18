import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Alert } from '../components/ui/Alert';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { formatMemberDate } from '../utils/validation';

export function DashboardPage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                Authenticated Session
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Hello, {user.name} ({user.role})
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Signed in as{' '}
                <span className="font-medium text-slate-800">{user.email}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/fd"
                className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
              >
                Compare Fixed Deposits
              </Link>
              <Link
                to="/loans"
                className="inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
              >
                Compare Loans &amp; EMI
              </Link>
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                >
                  Open Admin Console
                </Link>
              )}
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="p-5 transition hover:border-emerald-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Account Role
            </p>
            <p className="mt-2 text-lg font-semibold text-emerald-700">
              {user.role}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Role-based access control enabled
            </p>
          </Card>

          <Card className="p-5 transition hover:border-emerald-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Member Since
            </p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {formatMemberDate(user.createdAt)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Verified account record
            </p>
          </Card>

          <Card className="p-5 transition hover:border-emerald-200 sm:col-span-2 lg:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Session Security
            </p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              HttpOnly JWT Cookie
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Active 24-hour signed session
            </p>
          </Card>
        </div>

        <Alert variant="info">
          CompareX Module M1 (Authentication &amp; Role Management) is active.
          Banking comparison modules (FDs, Loans, Credit Cards) will appear here next.
        </Alert>
      </main>
    </div>
  );
}
