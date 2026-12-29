import { useCallback, useEffect, useState } from 'react';
import {
  downloadAdminCsv,
  fetchAdminLoginActivity,
  LoginActivityRecord,
} from '../../api/admin';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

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

export function AdminLoginActivityPanel() {
  const [items, setItems] = useState<LoginActivityRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [email, setEmail] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [eventType, setEventType] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState<'loginTime' | 'email' | 'eventType' | 'success'>('loginTime');
  const [sortDir, setSortDir] = useState<'ASC' | 'DESC'>('DESC');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminLoginActivity({
        email: email.trim() || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        eventType,
        status,
        sortBy,
        sortDir,
        page,
        limit: 20,
      });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load login activity.'));
    } finally {
      setLoading(false);
    }
  }, [email, dateFrom, dateTo, eventType, status, sortBy, sortDir, page]);

  const toggleSort = (field: 'loginTime' | 'email' | 'eventType' | 'success') => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'));
    } else {
      setSortBy(field);
      setSortDir(field === 'email' ? 'ASC' : 'DESC');
    }
    setPage(1);
  };

  const sortIndicator = (field: 'loginTime' | 'email' | 'eventType' | 'success') =>
    sortBy === field ? (sortDir === 'ASC' ? ' ↑' : ' ↓') : '';

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Login &amp; Auth Activity ({total})
          </h2>
          <p className="text-xs text-slate-500">
            Tracks login attempts, signups, logouts, and password resets without storing passwords or OTPs.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => downloadAdminCsv('login-activity')}
          className="rounded-xl px-3.5 py-2 text-xs"
        >
          Export Activity CSV
        </Button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-5">
        <input
          type="search"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by email..."
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#0b4ef6] focus:outline-none"
        />

        <input
          aria-label="Date from"
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
        />

        <input
          aria-label="Date to"
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
        />

        <select
          aria-label="Filter by event type"
          value={eventType}
          onChange={(e) => {
            setEventType(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
        >
          <option value="ALL">All Events</option>
          <option value="LOGIN">LOGIN</option>
          <option value="ADMIN_LOGIN">ADMIN_LOGIN</option>
          <option value="SIGNUP">SIGNUP</option>
          <option value="LOGOUT">LOGOUT</option>
          <option value="PASSWORD_RESET">PASSWORD_RESET</option>
        </select>

        <select
          aria-label="Filter by outcome"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
        >
          <option value="ALL">All Outcomes</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      {error && (
        <div className="mt-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">
                <button type="button" onClick={() => toggleSort('email')} className="hover:text-slate-900">
                  Email{sortIndicator('email')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">
                <button type="button" onClick={() => toggleSort('eventType')} className="hover:text-slate-900">
                  Event{sortIndicator('eventType')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">
                <button type="button" onClick={() => toggleSort('loginTime')} className="hover:text-slate-900">
                  Login / Event Time{sortIndicator('loginTime')}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">Logout Time</th>
              <th className="px-3 py-2.5 font-semibold">IP Address</th>
              <th className="px-3 py-2.5 font-semibold">Browser / Device</th>
              <th className="px-3 py-2.5 font-semibold">
                <button type="button" onClick={() => toggleSort('success')} className="hover:text-slate-900">
                  Status{sortIndicator('success')}
                </button>
              </th>
              <th className="py-2.5 pl-3 font-semibold">Failure Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">
                  Loading login activity...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">
                  No activity matching filters.
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-medium text-slate-900">
                    {row.email}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      {row.eventType}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                    {formatDateTime(row.loginTime)}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">
                    {formatDateTime(row.logoutTime)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600">
                    {row.ipAddress || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {row.browserDevice || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        row.success
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {row.success ? 'Success' : 'Failed'}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-rose-700">
                    {row.failureReason || '—'}
                  </td>
                </tr>
              ))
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
    </Card>
  );
}
