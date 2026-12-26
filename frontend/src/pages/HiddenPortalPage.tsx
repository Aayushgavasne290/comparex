import { useCallback, useEffect, useState } from 'react';
import {
  AdminBankRecord,
  AdminCardRecord,
  AdminFdRecord,
  AdminLoanRecord,
  adminLogout,
  AdminOverviewStats,
  AuditLogRecord,
  downloadAdminCsv,
  fetchAdminAuditLogs,
  fetchAdminBanks,
  fetchAdminCards,
  fetchAdminFdProducts,
  fetchAdminLoanProducts,
  fetchAdminMe,
  fetchAdminOverview,
} from '../api/admin';
import { AnnouncementsManager } from '../components/admin/AnnouncementsManager';
import {
  AdminBanksPanel,
  AdminCardsPanel,
  AdminFdPanel,
  AdminLoansPanel,
} from '../components/private/AdminCatalogPanels';
import { AdminLoginView } from '../components/private/AdminLoginView';
import { AdminUsersPanel } from '../components/private/AdminUsersPanel';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CompareXLogo } from '../components/ui/CompareXLogo';
import { useAuth } from '../context/AuthContext';
import { User } from '../types/auth';
import { NotFoundPage } from './NotFoundPage';

type AdminTab =
  | 'USERS'
  | 'BANKS'
  | 'FD'
  | 'LOANS'
  | 'CARDS'
  | 'ANNOUNCEMENTS'
  | 'AUDIT';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
}

export function HiddenPortalPage() {
  const { user: publicUser, loading: publicLoading } = useAuth();

  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('USERS');
  const [idleRemainingSec, setIdleRemainingSec] = useState(
    Math.floor(IDLE_TIMEOUT_MS / 1000),
  );

  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [banks, setBanks] = useState<AdminBankRecord[]>([]);
  const [fdProducts, setFdProducts] = useState<AdminFdRecord[]>([]);
  const [loanProducts, setLoanProducts] = useState<AdminLoanRecord[]>([]);
  const [cards, setCards] = useState<AdminCardRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  // Inject noindex, nofollow meta tag while on private pages.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow, noarchive';
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);

  const loadConsoleData = useCallback(async () => {
    try {
      const [ov, bk, fd, ln, cd, lg] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminBanks(),
        fetchAdminFdProducts(),
        fetchAdminLoanProducts(),
        fetchAdminCards(),
        fetchAdminAuditLogs(100),
      ]);
      setOverview(ov);
      setBanks(bk);
      setFdProducts(fd);
      setLoanProducts(ln);
      setCards(cd);
      setAuditLogs(lg);
    } catch {
      // Session expiry will be handled cleanly by sign-out / re-auth.
    }
  }, []);

  useEffect(() => {
    if (publicLoading) return;
    if (publicUser && publicUser.role !== 'ADMIN') {
      setCheckingSession(false);
      return;
    }

    let active = true;
    fetchAdminMe()
      .then((admin) => {
        if (active) {
          setAdminUser(admin);
        }
      })
      .catch(() => {
        if (active) {
          setAdminUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setCheckingSession(false);
        }
      });
    return () => {
      active = false;
    };
  }, [publicLoading, publicUser]);

  useEffect(() => {
    if (adminUser) {
      loadConsoleData();
    }
  }, [adminUser, loadConsoleData]);

  const handleLogout = useCallback(async () => {
    try {
      await adminLogout();
    } finally {
      setAdminUser(null);
    }
  }, []);

  // Enforce 30-minute idle timeout client-side in sync with sliding backend cookie.
  useEffect(() => {
    if (!adminUser) return;

    let deadline = Date.now() + IDLE_TIMEOUT_MS;

    const resetIdle = () => {
      deadline = Date.now() + IDLE_TIMEOUT_MS;
      setIdleRemainingSec(Math.floor(IDLE_TIMEOUT_MS / 1000));
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll'] as const;
    events.forEach((evt) =>
      window.addEventListener(evt, resetIdle, { passive: true }),
    );

    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setIdleRemainingSec(remaining);
      if (remaining === 0) {
        handleLogout();
      }
    }, 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, resetIdle));
      window.clearInterval(interval);
    };
  }, [adminUser, handleLogout]);

  if (publicLoading || checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-xs font-medium text-slate-500">
        Loading...
      </div>
    );
  }

  // Normal signed-in users opening the private path see a plain 404.
  if (publicUser && publicUser.role !== 'ADMIN') {
    return <NotFoundPage />;
  }

  if (!adminUser) {
    return <AdminLoginView onSuccess={(admin) => setAdminUser(admin)} />;
  }

  const idleMins = Math.floor(idleRemainingSec / 60);
  const idleSecs = idleRemainingSec % 60;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <CompareXLogo theme="light" size="md" />
            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Operations Console
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden text-slate-500 sm:inline">
              {adminUser.email}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium tabular-nums text-slate-600">
              Idle timeout: {String(idleMins).padStart(2, '0')}:
              {String(idleSecs).padStart(2, '0')}
            </span>
            <Button
              type="button"
              variant="secondary"
              onClick={handleLogout}
              className="rounded-xl px-3.5 py-1.5 text-xs"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {overview && (
          <section aria-label="Overview statistics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="p-4">
              <p className="text-xs font-medium text-slate-500">Total Users</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                {overview.totalUsers}
              </p>
              <p className="mt-1 text-[11px] text-emerald-700">
                +{overview.newSignupsThisWeek} this week
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-slate-500">Banks &amp; NBFCs</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                {overview.activeBanks} / {overview.totalBanks}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Active / total</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-slate-500">FD Products</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                {overview.activeFdRecords} / {overview.totalFdRecords}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Active / total</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-slate-500">Loans &amp; Cards</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                {overview.activeLoanRecords + overview.activeCardRecords}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {overview.activeLoanRecords} loans · {overview.activeCardRecords} cards active
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-slate-500">Last Data Update</p>
              <p className="mt-2 text-sm font-bold text-slate-900">
                {formatDateTime(overview.lastDataUpdateDate)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Catalog timestamp</p>
            </Card>
          </section>
        )}

        <nav
          aria-label="Operations sections"
          className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
        >
          {(
            [
              ['USERS', 'Users'],
              ['BANKS', 'Banks'],
              ['FD', 'FD Rates'],
              ['LOANS', 'Loans & Fees'],
              ['CARDS', 'Credit Cards'],
              ['ANNOUNCEMENTS', 'Announcements'],
              ['AUDIT', 'Audit Log'],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tabId
                  ? 'bg-[#0f172a] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {activeTab === 'USERS' && (
          <AdminUsersPanel
            currentAdminId={adminUser.id}
            onDataChanged={loadConsoleData}
          />
        )}

        {activeTab === 'BANKS' && (
          <AdminBanksPanel banks={banks} onRefresh={loadConsoleData} />
        )}

        {activeTab === 'FD' && (
          <AdminFdPanel
            banks={banks}
            fdProducts={fdProducts}
            onRefresh={loadConsoleData}
          />
        )}

        {activeTab === 'LOANS' && (
          <AdminLoansPanel
            banks={banks}
            loanProducts={loanProducts}
            onRefresh={loadConsoleData}
          />
        )}

        {activeTab === 'CARDS' && (
          <AdminCardsPanel
            banks={banks}
            cards={cards}
            onRefresh={loadConsoleData}
          />
        )}

        {activeTab === 'ANNOUNCEMENTS' && <AnnouncementsManager />}

        {activeTab === 'AUDIT' && (
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Audit Log ({auditLogs.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Tracks who changed what and when across admin actions.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => downloadAdminCsv('audit-logs')}
                className="rounded-xl px-3.5 py-2 text-xs"
              >
                Export Audit CSV
              </Button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">When</th>
                    <th className="px-3 py-2.5 font-semibold">Actor</th>
                    <th className="px-3 py-2.5 font-semibold">Action</th>
                    <th className="px-3 py-2.5 font-semibold">Target</th>
                    <th className="px-3 py-2.5 font-semibold">Summary</th>
                    <th className="py-2.5 pl-3 text-right font-semibold">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">
                        {log.actorEmail}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {log.entityType}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{log.summary}</td>
                      <td className="py-2.5 pl-3 text-right font-mono text-[11px] text-slate-400">
                        {log.ipAddress || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
