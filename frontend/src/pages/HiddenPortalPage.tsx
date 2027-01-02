import { useCallback, useEffect, useState } from 'react';
import {
  AdminAnalyticsResponse,
  AdminBankRecord,
  AdminCardRecord,
  AdminComparisonRecord,
  AdminFdRecord,
  AdminLoanRecord,
  AdminLoginAttemptRecord,
  adminLogout,
  AdminOtpMetaRecord,
  AdminOverviewStats,
  AdminSiteSettingRecord,
  AuditLogRecord,
  fetchAdminAnalytics,
  fetchAdminAuditLogs,
  fetchAdminBanks,
  fetchAdminCards,
  fetchAdminComparisonActivity,
  fetchAdminFdProducts,
  fetchAdminLoanProducts,
  fetchAdminLoginAttempts,
  fetchAdminMe,
  fetchAdminOtpCodes,
  fetchAdminOverview,
  fetchAdminSiteSettings,
} from '../api/admin';
import { AnnouncementItem, fetchAdminAnnouncements } from '../api/announcements';
import { AnnouncementsManager } from '../components/admin/AnnouncementsManager';
import { AdminAnalyticsPanel } from '../components/private/AdminAnalyticsPanel';
import {
  AdminBanksPanel,
  AdminCardsPanel,
  AdminFdPanel,
  AdminLoansPanel,
  AdminRewardsPanel,
} from '../components/private/AdminCatalogPanels';
import { AdminLoginActivityPanel } from '../components/private/AdminLoginActivityPanel';
import { AdminLoginView } from '../components/private/AdminLoginView';
import {
  AdminAuditLogsPanel,
  AdminComparisonsPanel,
  AdminLoginAttemptsPanel,
  AdminOtpCodesPanel,
  AdminSiteSettingsPanel,
} from '../components/private/AdminSystemTables';
import { AdminUserDetailView } from '../components/private/AdminUserDetailView';
import { AdminUsersPanel } from '../components/private/AdminUsersPanel';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CompareXLogo } from '../components/ui/CompareXLogo';
import { useAuth } from '../context/AuthContext';
import { User } from '../types/auth';
import { extractApiErrorMessage } from '../utils/validation';
import { NotFoundPage } from './NotFoundPage';

export type AdminSection =
  | 'ANALYTICS'
  | 'USERS'
  | 'ACTIVITY'
  | 'BANKS'
  | 'FD'
  | 'LOANS'
  | 'CARDS'
  | 'REWARDS'
  | 'AUDIT'
  | 'COMPARISONS'
  | 'ANNOUNCEMENTS'
  | 'SITE_SETTINGS'
  | 'OTP_CODES'
  | 'LOGIN_ATTEMPTS';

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
  const [activeSection, setActiveSection] = useState<AdminSection>('USERS');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [consoleError, setConsoleError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [idleRemainingSec, setIdleRemainingSec] = useState(
    Math.floor(IDLE_TIMEOUT_MS / 1000),
  );

  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [banks, setBanks] = useState<AdminBankRecord[]>([]);
  const [fdProducts, setFdProducts] = useState<AdminFdRecord[]>([]);
  const [loanProducts, setLoanProducts] = useState<AdminLoanRecord[]>([]);
  const [cards, setCards] = useState<AdminCardRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [comparisons, setComparisons] = useState<AdminComparisonRecord[]>([]);
  const [otpCodes, setOtpCodes] = useState<AdminOtpMetaRecord[]>([]);
  const [loginAttempts, setLoginAttempts] = useState<AdminLoginAttemptRecord[]>([]);
  const [siteSettings, setSiteSettings] = useState<AdminSiteSettingRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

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
    setRefreshing(true);
    setConsoleError(null);
    try {
      const [ov, an, bk, fd, ln, cd, lg, cp, ot, la, ss, ann] =
        await Promise.all([
          fetchAdminOverview(),
          fetchAdminAnalytics(14),
          fetchAdminBanks(),
          fetchAdminFdProducts(),
          fetchAdminLoanProducts(),
          fetchAdminCards(),
          fetchAdminAuditLogs(500),
          fetchAdminComparisonActivity(500),
          fetchAdminOtpCodes(500),
          fetchAdminLoginAttempts(500),
          fetchAdminSiteSettings(),
          fetchAdminAnnouncements(),
        ]);
      setOverview(ov);
      setAnalytics(an);
      setBanks(bk);
      setFdProducts(fd);
      setLoanProducts(ln);
      setCards(cd);
      setAuditLogs(lg);
      setComparisons(cp);
      setOtpCodes(ot);
      setLoginAttempts(la);
      setSiteSettings(ss);
      setAnnouncements(ann);
    } catch (err) {
      setConsoleError(
        extractApiErrorMessage(
          err,
          'Could not load admin dashboard data. Try refreshing or signing in again.',
        ),
      );
    } finally {
      setRefreshing(false);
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
      void loadConsoleData();
    }
  }, [adminUser, loadConsoleData]);

  const handleLogout = useCallback(async () => {
    try {
      await adminLogout();
    } finally {
      setAdminUser(null);
      setSelectedUserId(null);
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
        void handleLogout();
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

  const sidebarGroups: Array<{
    heading: string;
    items: Array<{ id: AdminSection; label: string; badge?: number | string }>;
  }> = [
    {
      heading: 'Overview',
      items: [{ id: 'ANALYTICS', label: 'Charts & Analytics' }],
    },
    {
      heading: 'Users & Security',
      items: [
        { id: 'USERS', label: 'Users (users)', badge: overview?.totalUsers },
        { id: 'ACTIVITY', label: 'Login Activity' },
        { id: 'AUDIT', label: 'Audit Log', badge: auditLogs.length },
        { id: 'OTP_CODES', label: 'OTP Logs (otp_codes)', badge: otpCodes.length },
        {
          id: 'LOGIN_ATTEMPTS',
          label: 'Lockouts',
          badge: loginAttempts.length,
        },
      ],
    },
    {
      heading: 'Financial Data',
      items: [
        { id: 'BANKS', label: 'Banks (banks)', badge: banks.length },
        { id: 'FD', label: 'FD Rates', badge: fdProducts.length },
        { id: 'LOANS', label: 'Loans & Fees', badge: loanProducts.length },
        { id: 'CARDS', label: 'Credit Cards', badge: cards.length },
        { id: 'REWARDS', label: 'Card Rewards', badge: cards.length },
      ],
    },
    {
      heading: 'Activity & Content',
      items: [
        {
          id: 'COMPARISONS',
          label: 'Comparisons',
          badge: comparisons.length,
        },
        {
          id: 'ANNOUNCEMENTS',
          label: 'Content & Banners',
          badge: announcements.length,
        },
        {
          id: 'SITE_SETTINGS',
          label: 'Site Settings Table',
          badge: siteSettings.length,
        },
      ],
    },
  ];

  const selectSection = (nextSection: AdminSection) => {
    setActiveSection(nextSection);
    setSelectedUserId(null);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              Tables
            </button>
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
              disabled={refreshing}
              onClick={() => void loadConsoleData()}
              className="rounded-xl px-3.5 py-1.5 text-xs"
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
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

      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start">
        <aside
          aria-label="Database tables navigation"
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-20 lg:block lg:w-64`}
        >
          <div className="space-y-4">
            {sidebarGroups.map((group) => (
              <div key={group.heading}>
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.heading}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {group.items.map((item) => {
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectSection(item.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                          active
                            ? 'bg-[#0f172a] text-white'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {item.badge !== undefined && (
                          <span
                            className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                              active
                                ? 'bg-white/15 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          {consoleError && (
            <Alert variant="error">{consoleError}</Alert>
          )}
          {overview && (
            <section
              aria-label="Overview statistics"
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6"
            >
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
                <p className="text-xs font-medium text-slate-500">
                  Active Users Today
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                  {overview.activeUsersToday}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Signed in today
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">
                  Failed Logins Today
                </p>
                <p
                  className={`mt-1 text-2xl font-bold tabular-nums ${
                    overview.failedLoginsToday > 0
                      ? 'text-rose-600'
                      : 'text-slate-900'
                  }`}
                >
                  {overview.failedLoginsToday}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Auth failures</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">
                  FD &amp; Bank Records
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                  {overview.activeFdRecords}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Across {overview.activeBanks}/{overview.totalBanks} banks
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">
                  Loans &amp; Cards
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                  {overview.activeLoanRecords + overview.activeCardRecords}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {overview.activeLoanRecords} loans · {overview.activeCardRecords} cards
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-slate-500">
                  Last Data Update
                </p>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {formatDateTime(overview.lastDataUpdateDate)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Catalog timestamp
                </p>
              </Card>
            </section>
          )}

          {activeSection === 'ANALYTICS' && (
            <AdminAnalyticsPanel analytics={analytics} />
          )}

          {activeSection === 'USERS' && selectedUserId && (
            <AdminUserDetailView
              userId={selectedUserId}
              currentAdminId={adminUser.id}
              onBack={() => setSelectedUserId(null)}
              onUserDeleted={() => {
                setSelectedUserId(null);
                void loadConsoleData();
              }}
              onDataChanged={loadConsoleData}
            />
          )}

          {activeSection === 'USERS' && !selectedUserId && (
            <AdminUsersPanel
              currentAdminId={adminUser.id}
              onSelectUser={(uid) => setSelectedUserId(uid)}
              onDataChanged={loadConsoleData}
            />
          )}

          {activeSection === 'ACTIVITY' && <AdminLoginActivityPanel />}

          {activeSection === 'BANKS' && (
            <AdminBanksPanel banks={banks} onRefresh={loadConsoleData} />
          )}

          {activeSection === 'FD' && (
            <AdminFdPanel
              banks={banks}
              fdProducts={fdProducts}
              onRefresh={loadConsoleData}
            />
          )}

          {activeSection === 'LOANS' && (
            <AdminLoansPanel
              banks={banks}
              loanProducts={loanProducts}
              onRefresh={loadConsoleData}
            />
          )}

          {activeSection === 'CARDS' && (
            <AdminCardsPanel
              banks={banks}
              cards={cards}
              onRefresh={loadConsoleData}
            />
          )}

          {activeSection === 'REWARDS' && <AdminRewardsPanel cards={cards} />}

          {activeSection === 'AUDIT' && (
            <AdminAuditLogsPanel logs={auditLogs} />
          )}

          {activeSection === 'COMPARISONS' && (
            <AdminComparisonsPanel comparisons={comparisons} />
          )}

          {activeSection === 'ANNOUNCEMENTS' && <AnnouncementsManager />}

          {activeSection === 'SITE_SETTINGS' && (
            <AdminSiteSettingsPanel
              settings={siteSettings}
              announcements={announcements}
            />
          )}

          {activeSection === 'OTP_CODES' && (
            <AdminOtpCodesPanel otpCodes={otpCodes} />
          )}

          {activeSection === 'LOGIN_ATTEMPTS' && (
            <AdminLoginAttemptsPanel attempts={loginAttempts} />
          )}
        </main>
      </div>
    </div>
  );
}
