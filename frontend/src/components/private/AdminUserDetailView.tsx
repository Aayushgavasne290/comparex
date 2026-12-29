import { useCallback, useEffect, useState } from 'react';
import {
  AdminUserDetailResponse,
  deleteAdminUser,
  fetchAdminUserDetail,
  forceLogoutAdminUser,
  resendAdminUserVerification,
  sendAdminPasswordResetLink,
  setAdminUserBlocked,
} from '../../api/admin';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

type DetailConfirmAction =
  | 'SEND_RESET'
  | 'RESEND_VERIFY'
  | 'FORCE_LOGOUT'
  | 'BLOCK'
  | 'UNBLOCK'
  | 'DELETE';

interface AdminUserDetailViewProps {
  userId: string;
  currentAdminId?: string;
  onBack: () => void;
  onUserDeleted?: () => void;
  onDataChanged?: () => Promise<void> | void;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

export function AdminUserDetailView({
  userId,
  currentAdminId,
  onBack,
  onUserDeleted,
  onDataChanged,
}: AdminUserDetailViewProps) {
  const [detail, setDetail] = useState<AdminUserDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<DetailConfirmAction | null>(
    null,
  );
  const [actionBusy, setActionBusy] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminUserDetail(userId);
      setDetail(res);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load user details.'));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <Card className="p-6 text-xs text-slate-500">Loading user profile...</Card>
    );
  }

  if (error || !detail) {
    return (
      <Card className="p-6 space-y-4">
        <Alert variant="error">{error || 'User not found.'}</Alert>
        <Button type="button" variant="secondary" onClick={onBack} className="rounded-xl px-4 py-2 text-xs">
          Back to Users
        </Button>
      </Card>
    );
  }

  const { user, loginHistory, comparisons } = detail;
  const isSelf = Boolean(currentAdminId && currentAdminId === user.id);

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    setActionSuccess(null);
    setActionError(null);
    setActionBusy(true);
    try {
      if (pendingAction === 'SEND_RESET') {
        const res = await sendAdminPasswordResetLink(user.id);
        setActionSuccess(res.message);
      } else if (pendingAction === 'RESEND_VERIFY') {
        const res = await resendAdminUserVerification(user.id);
        setActionSuccess(res.message);
      } else if (pendingAction === 'FORCE_LOGOUT') {
        const res = await forceLogoutAdminUser(user.id);
        setActionSuccess(res.message);
      } else if (pendingAction === 'BLOCK') {
        await setAdminUserBlocked(user.id, true);
        setActionSuccess(`Blocked ${user.email}.`);
      } else if (pendingAction === 'UNBLOCK') {
        await setAdminUserBlocked(user.id, false);
        setActionSuccess(`Unblocked ${user.email}.`);
      } else if (pendingAction === 'DELETE') {
        await deleteAdminUser(user.id);
        setPendingAction(null);
        onUserDeleted?.();
        return;
      }
      setPendingAction(null);
      await loadDetail();
      await onDataChanged?.();
    } catch (err) {
      setActionError(extractApiErrorMessage(err, 'Action failed.'));
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  user.role === 'ADMIN'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {user.role}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  user.isBlocked
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {user.isBlocked ? 'Blocked' : 'Active'}
              </span>
              {user.isOnline && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Online now
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">{user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="brand"
              disabled={actionBusy}
              onClick={() => setPendingAction('SEND_RESET')}
              className="rounded-xl px-3.5 py-2 text-xs"
            >
              Send password reset link
            </Button>

            {!user.emailVerified && (
              <Button
                type="button"
                variant="secondary"
                disabled={actionBusy}
                onClick={() => setPendingAction('RESEND_VERIFY')}
                className="rounded-xl px-3.5 py-2 text-xs"
              >
                Resend verification
              </Button>
            )}

            {!isSelf && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={actionBusy}
                  onClick={() => setPendingAction('FORCE_LOGOUT')}
                  className="rounded-xl border-amber-200 px-3.5 py-2 text-xs text-amber-800 hover:bg-amber-50"
                >
                  Force logout
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={actionBusy}
                  onClick={() =>
                    setPendingAction(user.isBlocked ? 'UNBLOCK' : 'BLOCK')
                  }
                  className="rounded-xl px-3.5 py-2 text-xs"
                >
                  {user.isBlocked ? 'Unblock' : 'Block'}
                </Button>

                {user.role !== 'ADMIN' && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={actionBusy}
                    onClick={() => setPendingAction('DELETE')}
                    className="rounded-xl border-rose-200 px-3.5 py-2 text-xs text-rose-700 hover:bg-rose-50"
                  >
                    Delete user
                  </Button>
                )}
              </>
            )}

            <Button
              type="button"
              variant="secondary"
              onClick={onBack}
              className="rounded-xl px-3.5 py-2 text-xs"
            >
              Back to Users
            </Button>
          </div>
        </div>

        {actionError && (
          <div className="mt-4">
            <Alert variant="error">{actionError}</Alert>
          </div>
        )}
        {actionSuccess && (
          <div className="mt-4">
            <Alert variant="success">{actionSuccess}</Alert>
          </div>
        )}

        <dl className="mt-5 grid gap-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-slate-500">Phone</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {user.phoneNumber || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Email Verified</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {user.emailVerified ? 'Yes' : 'No'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Phone Verified</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {user.phoneVerified ? 'Yes' : 'No'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Password Set</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {user.passwordSet ? 'Yes' : 'No'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Password Last Changed</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {formatDateTime(user.passwordChangedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Total Logins</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">
              {user.totalLogins}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Last Login</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {formatDateTime(user.lastLogin)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Last Seen</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {user.isOnline ? 'Online now' : formatDateTime(user.lastSeen)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Joined</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {formatDateTime(user.createdAt)}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900">
          Login History ({loginHistory.length})
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Event</th>
                <th className="px-3 py-2 font-semibold">Login / Event Time</th>
                <th className="px-3 py-2 font-semibold">Logout Time</th>
                <th className="px-3 py-2 font-semibold">IP Address</th>
                <th className="px-3 py-2 font-semibold">Browser / Device</th>
                <th className="py-2 pl-3 font-semibold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loginHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No login or auth events recorded for this user yet.
                  </td>
                </tr>
              ) : (
                loginHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-2 pr-3 font-mono text-[11px] font-semibold text-slate-800">
                      {item.eventType}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                      {formatDateTime(item.loginTime)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                      {formatDateTime(item.logoutTime)}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                      {item.ipAddress || '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {item.browserDevice || '—'}
                    </td>
                    <td className="py-2 pl-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.success
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {item.success
                          ? 'Success'
                          : item.failureReason || 'Failed'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900">
          Comparison Activity ({comparisons.length})
        </h3>
        <p className="text-xs text-slate-500">
          Recent FD, Loan, and Credit Card comparisons run while signed into this account.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Tool</th>
                <th className="px-3 py-2 font-semibold">Parameters</th>
                <th className="py-2 pl-3 text-right font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisons.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-slate-500">
                    No comparison history recorded for this account yet.
                  </td>
                </tr>
              ) : (
                comparisons.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-2 pr-3">
                      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0b4ef6]">
                        {c.toolType}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-700">{c.summary}</td>
                    <td className="py-2 pl-3 text-right text-slate-500">
                      {formatDateTime(c.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <Card className="w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Confirm Admin Action
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {pendingAction === 'SEND_RESET' &&
                `Email a password reset link and OTP code to ${user.email}?`}
              {pendingAction === 'RESEND_VERIFY' &&
                `Resend an email verification OTP to ${user.email}?`}
              {pendingAction === 'FORCE_LOGOUT' &&
                `Force sign out ${user.email} from all active sessions?`}
              {pendingAction === 'BLOCK' &&
                `Block ${user.email} from signing in and end active sessions?`}
              {pendingAction === 'UNBLOCK' &&
                `Unblock ${user.email} and restore login access?`}
              {pendingAction === 'DELETE' &&
                `Permanently delete ${user.email}? This action cannot be undone.`}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                disabled={actionBusy}
                onClick={() => setPendingAction(null)}
                className="rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="brand"
                loading={actionBusy}
                loadingText="Applying..."
                onClick={executeConfirmedAction}
                className="rounded-xl px-4 py-2 text-xs"
              >
                Confirm
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
