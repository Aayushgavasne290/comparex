import { Link } from 'react-router-dom';
import { AnnouncementsManager } from '../components/admin/AnnouncementsManager';
import { AdminEmptyCabinetIllustration } from '../components/illustrations/FlowStateIllustrations';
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
    <div className="min-h-screen bg-[#f8fafc]">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Card className="overflow-hidden p-6 sm:p-8">
          <div className="grid items-center gap-6 sm:grid-cols-[1fr_180px]">
            <div>
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                ADMIN CONSOLE
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                CompareX Admin Console
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Welcome,{' '}
                <span className="font-semibold text-slate-900">{user.name}</span>.
                Manage site-wide announcements, alerts, and notification bell
                updates from here.
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
                >
                  Back to Home
                </Link>
                <Link
                  to="/ai-assistant"
                  className="inline-flex items-center justify-center rounded-xl bg-blue-50 px-4 py-2 text-xs font-semibold text-[#155eef] transition hover:bg-blue-100"
                >
                  Open AI Assistant →
                </Link>
              </div>
            </div>

            <div className="mx-auto w-36 shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm sm:w-44">
              <AdminEmptyCabinetIllustration className="h-auto w-full rounded-xl" />
            </div>
          </div>
        </Card>

        <Alert variant="success">
          Admin role active. Announcements created or toggled below update both
          the top banner and the user notification bell in real time.
        </Alert>

        <AnnouncementsManager />
      </main>
    </div>
  );
}
