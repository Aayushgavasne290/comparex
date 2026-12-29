import { useCallback, useEffect, useState } from 'react';
import {
  AdminUserRecord,
  deleteAdminUser,
  downloadAdminCsv,
  fetchAdminUsers,
  forceLogoutAdminUser,
  setAdminUserBlocked,
} from '../../api/admin';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface PendingAction {
  type: 'BLOCK' | 'UNBLOCK' | 'FORCE_LOGOUT' | 'DELETE';
  user: AdminUserRecord;
}

type SortField =
  | 'createdAt'
  | 'lastLogin'
  | 'lastSeen'
  | 'totalLogins'
  | 'name'
  | 'email'
  | 'role'
  | 'isBlocked';

interface AdminUsersPanelProps {
  currentAdminId: string;
  onSelectUser: (userId: string) => void;
  onDataChanged: () => void;
}

function formatDateTimeCell(iso: string | null): string {
  if (!iso) return 'Never';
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

export function AdminUsersPanel({
  currentAdminId,
  onSelectUser,
  onDataChanged,
}: AdminUsersPanelProps) {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [verifiedFilter, setVerifiedFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<'ASC' | 'DESC'>('DESC');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminUsers({
        search: search.trim() || undefined,
        role: roleFilter,
        verified: verifiedFilter,
        status: statusFilter,
        sortBy,
        sortDir,
        page,
        limit: 15,
      });
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, verifiedFilter, statusFilter, sortBy, sortDir, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'));
    } else {
      setSortBy(field);
      setSortDir(field === 'name' || field === 'email' ? 'ASC' : 'DESC');
    }
    setPage(1);
  };

  const sortIndicator = (field: SortField) => {
    if (sortBy !== field) return '';
    return sortDir === 'ASC' ? ' ↑' : ' ↓';
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const { type, user } = pendingAction;
      if (type === 'BLOCK') {
        await setAdminUserBlocked(user.id, true);
        setSuccess(`Blocked ${user.email}.`);
      } else if (type === 'UNBLOCK') {
        await setAdminUserBlocked(user.id, false);
        setSuccess(`Unblocked ${user.email}.`);
      } else if (type === 'FORCE_LOGOUT') {
        const res = await forceLogoutAdminUser(user.id);
        setSuccess(res.message);
      } else if (type === 'DELETE') {
        await deleteAdminUser(user.id);
        setSuccess(`Deleted user ${user.email}.`);
      }
      setPendingAction(null);
      await loadUsers();
      onDataChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Action failed.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Users ({total})</h2>
          <p className="text-xs text-slate-500">
            Search, filter, sort, inspect user login history, manage roles, or export CSV.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => downloadAdminCsv('users')}
          className="rounded-xl px-3.5 py-2 text-xs"
        >
          Export Users CSV
        </Button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-5">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, email, phone..."
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#0b4ef6] focus:outline-none sm:col-span-2"
        />

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
        >
          <option value="ALL">All Roles</option>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
        </select>

        <select
          aria-label="Filter by verified status"
          value={verifiedFilter}
          onChange={(e) => {
            setVerifiedFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
        >
          <option value="ALL">All Verification</option>
          <option value="VERIFIED">Verified</option>
          <option value="UNVERIFIED">Unverified</option>
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
        >
          <option value="ALL">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="BLOCKED">Blocked</option>
        </select>
      </div>

      {error && (
        <div className="mt-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      {success && (
        <div className="mt-4">
          <Alert variant="success">{success}</Alert>
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[1140px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="hover:text-slate-900"
                >
                  User{sortIndicator('name')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">Phone</th>
              <th className="px-3 py-2.5 font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSort('role')}
                  className="hover:text-slate-900"
                >
                  Role{sortIndicator('role')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">Verified</th>
              <th className="px-3 py-2.5 font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSort('isBlocked')}
                  className="hover:text-slate-900"
                >
                  Status{sortIndicator('isBlocked')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSort('lastLogin')}
                  className="hover:text-slate-900"
                >
                  Last Login{sortIndicator('lastLogin')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSort('lastSeen')}
                  className="hover:text-slate-900"
                >
                  Last Seen{sortIndicator('lastSeen')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSort('totalLogins')}
                  className="hover:text-slate-900"
                >
                  Logins{sortIndicator('totalLogins')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">Password Set</th>
              <th className="px-3 py-2.5 font-semibold">Password Changed</th>
              <th className="px-3 py-2.5 font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSort('createdAt')}
                  className="hover:text-slate-900"
                >
                  Joined{sortIndicator('createdAt')}
                </button>
              </th>
              <th className="py-2.5 pl-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={12} className="py-8 text-center text-slate-500">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-8 text-center text-slate-500">
                  No users match the selected filters.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u.id === currentAdminId;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => onSelectUser(u.id)}
                        className="text-left hover:underline"
                      >
                        <p className="font-semibold text-[#0b4ef6]">{u.name}</p>
                        <p className="text-[11px] text-slate-500">{u.email}</p>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-slate-600">
                      {u.phoneNumber || '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          u.role === 'ADMIN'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-600">
                      {u.emailVerified ? 'Email ' : ''}
                      {u.phoneVerified ? 'Phone' : ''}
                      {!u.emailVerified && !u.phoneVerified ? 'Unverified' : ''}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          u.isBlocked
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {u.isBlocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                      {formatDateTimeCell(u.lastLogin)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {u.isOnline ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Online now
                        </span>
                      ) : (
                        <span className="text-slate-500">
                          {formatDateTimeCell(u.lastSeen)}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums text-slate-800">
                      {u.totalLogins}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          u.passwordSet
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {u.passwordSet ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                      {u.passwordChangedAt
                        ? formatDateTimeCell(u.passwordChangedAt)
                        : '—'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectUser(u.id)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Details
                        </button>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({
                                  type: 'FORCE_LOGOUT',
                                  user: u,
                                })
                              }
                              className="rounded-lg border border-amber-200 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-50"
                            >
                              Force Logout
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({
                                  type: u.isBlocked ? 'UNBLOCK' : 'BLOCK',
                                  user: u,
                                })
                              }
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              {u.isBlocked ? 'Unblock' : 'Block'}
                            </button>

                            {u.role !== 'ADMIN' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({ type: 'DELETE', user: u })
                                }
                                className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                Delete
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
        <span>
          Total: {total} rows · Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg px-3 py-1.5 text-xs"
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg px-3 py-1.5 text-xs"
          >
            Next
          </Button>
        </div>
      </div>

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
              {pendingAction.type === 'BLOCK' &&
                `Block ${pendingAction.user.email} from signing in?`}
              {pendingAction.type === 'UNBLOCK' &&
                `Restore access for ${pendingAction.user.email}?`}
              {pendingAction.type === 'FORCE_LOGOUT' &&
                `Force sign out ${pendingAction.user.email} from all active browsers and sessions?`}
              {pendingAction.type === 'DELETE' &&
                `Permanently delete user ${pendingAction.user.email}? This action cannot be undone.`}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => setPendingAction(null)}
                className="rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="brand"
                loading={busy}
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
    </Card>
  );
}
