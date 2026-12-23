import { Link } from 'react-router-dom';
import { AnnouncementsManager } from '../components/admin/AnnouncementsManager';
import { Navbar } from '../components/Navbar';
import { Alert } from '../components/ui/Alert';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export function AdminPage() {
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
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                ADMIN ONLY
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Admin Console Placeholder
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Welcome,{' '}
                <span className="font-semibold text-slate-800">{user.name}</span>.
                You have access to the role-protected{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                  /admin
                </code>{' '}
                route.
              </p>
            </div>

            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              Back to Dashboard
            </Link>
          </div>
        </Card>

        <Alert variant="success">
          Role guard verification succeeded. Announcements management is active
          below; product management tools will be added in upcoming modules.
        </Alert>

        <AnnouncementsManager />
      </main>
    </div>
  );
}
