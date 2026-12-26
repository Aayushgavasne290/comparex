import { useCallback, useEffect, useState } from 'react';
import {
  AdminUserRecord,
  deleteAdminUser,
  downloadAdminCsv,
  fetchAdminUsers,
  setAdminUserBlocked,
  setAdminUserRole,
} from '../../api/admin';
import { UserRole } from '../../types/auth';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface PendingAction {
  type: 'BLOCK' | 'UNBLOCK' | 'ROLE' | 'DELETE';
  user: AdminUserRecord;
  nextRole?: UserRole;
}

interface AdminUsersPanelProps {
  currentAdminId: string;
  onDataChanged: () => void;
}

export function AdminUsersPanel({
  currentAdminId,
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
  }, [search, roleFilter, verifiedFilter, statusFilter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const { type, user, nextRole } = pendingAction;
      if (type === 'BLOCK') {
        await setAdminUserBlocked(user.id, true);
        setSuccess(`Blocked ${user.email}.`);
      } else if (type === 'UNBLOCK') {
        await setAdminUserBlocked(user.id, false);
        setSuccess(`Unblocked ${user.email}.`);
      } else if (type === 'ROLE' && nextRole) {
        await setAdminUserRole(user.id, nextRole);
        setSuccess(`Updated role for ${user.email} to ${nextRole}.`);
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
            Search, filter, manage status/roles, or export safe user records to CSV.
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

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, email, phone..."
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#0b4ef6] focus:outline-none"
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
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">User</th>
              <th className="px-3 py-2.5 font-semibold">Phone</th>
              <th className="px-3 py-2.5 font-semibold">Role</th>
              <th className="px-3 py-2.5 font-semibold">Verified</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 font-semibold">Joined</th>
              <th className="py-2.5 pl-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  No users match the selected filters.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u.id === currentAdminId;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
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
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      {isSelf ? (
                        <span className="text-[11px] text-slate-400">Current session</span>
                      ) : (
                        <div className="flex flex-wrap justify-end gap-1.5">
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

                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                type: 'ROLE',
                                user: u,
                                nextRole: u.role === 'ADMIN' ? 'USER' : 'ADMIN',
                              })
                            }
                            className="rounded-lg border border-blue-200 px-2 py-1 text-[11px] font-semibold text-[#0b4ef6] hover:bg-blue-50"
                          >
                            Make {u.role === 'ADMIN' ? 'USER' : 'ADMIN'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({ type: 'DELETE', user: u })
                            }
                            className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      )}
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
          Page {page} of {totalPages}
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
              {pendingAction.type === 'ROLE' &&
                `Change role for ${pendingAction.user.email} from ${pendingAction.user.role} to ${pendingAction.nextRole}?`}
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
