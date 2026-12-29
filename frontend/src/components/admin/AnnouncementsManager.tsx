import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AnnouncementItem,
  AnnouncementType,
  createAnnouncement,
  deleteAnnouncement,
  fetchAdminAnnouncements,
  updateAnnouncement,
} from '../../api/announcements';
import { AdminSiteContentManager } from '../private/AdminSiteContentManager';
import {
  ANNOUNCEMENT_TYPE_STYLES,
  notifyAnnouncementsUpdated,
} from '../../utils/announcements';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { AdminEmptyCabinetIllustration } from '../illustrations/FlowStateIllustrations';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

const TYPE_OPTIONS: readonly AnnouncementType[] = [
  'INFO',
  'NEW',
  'WARNING',
  'SUCCESS',
];

function toDateTimeLocalValue(isoDate: string | null): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatWindowDate(isoDate: string | null): string {
  if (!isoDate) return 'Always';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export function AnnouncementsManager() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<AnnouncementType>('INFO');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminAnnouncements();
      setItems(data);
    } catch (err) {
      setError(
        extractApiErrorMessage(err, 'Failed to load announcements list.'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setMessage('');
    setType('INFO');
    setStartsAt('');
    setEndsAt('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 80) {
      setError('Title must be between 3 and 80 characters.');
      return;
    }
    if (trimmedMessage.length < 5 || trimmedMessage.length > 280) {
      setError('Message must be between 5 and 280 characters.');
      return;
    }
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      setError('End date must be after start date.');
      return;
    }

    const payload = {
      title: trimmedTitle,
      message: trimmedMessage,
      type,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateAnnouncement(editingId, payload);
        setSuccess('Announcement updated successfully.');
      } else {
        await createAnnouncement({ ...payload, isActive: true });
        setSuccess('Announcement created successfully.');
      }
      resetForm();
      await loadAnnouncements();
      notifyAnnouncementsUpdated();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not save announcement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: AnnouncementItem) => {
    setError(null);
    setSuccess(null);
    setBusyId(item.id);
    try {
      await updateAnnouncement(item.id, { isActive: !item.isActive });
      setSuccess(
        item.isActive
          ? 'Announcement deactivated.'
          : 'Announcement activated.',
      );
      await loadAnnouncements();
      notifyAnnouncementsUpdated();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not update status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    setBusyId(id);
    try {
      await deleteAnnouncement(id);
      if (editingId === id) {
        resetForm();
      }
      setSuccess('Announcement deleted.');
      await loadAnnouncements();
      notifyAnnouncementsUpdated();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not delete announcement.'));
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (item: AnnouncementItem) => {
    setError(null);
    setSuccess(null);
    setEditingId(item.id);
    setTitle(item.title);
    setMessage(item.message);
    setType(item.type);
    setStartsAt(toDateTimeLocalValue(item.startsAt));
    setEndsAt(toDateTimeLocalValue(item.endsAt));
  };

  const visibleItems =
    statusFilter === 'ALL'
      ? items
      : items.filter((item) =>
          statusFilter === 'ACTIVE' ? item.isActive : !item.isActive,
        );

  return (
    <div className="space-y-6">
      <AdminSiteContentManager />

      <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#155eef]">
            Site Broadcasts
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            Announcements
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Publish banners and notification bell updates for CompareX users.
          </p>
        </div>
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

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5"
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <div>
            <label
              htmlFor="announcement-title"
              className="block text-xs font-semibold text-slate-700"
            >
              Title (3–80 chars)
            </label>
            <input
              id="announcement-title"
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FD rates updated"
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
            />
          </div>

          <div>
            <label
              htmlFor="announcement-type"
              className="block text-xs font-semibold text-slate-700"
            >
              Type
            </label>
            <select
              id="announcement-type"
              value={type}
              onChange={(e) => setType(e.target.value as AnnouncementType)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
            >
              {TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="announcement-message"
            className="block text-xs font-semibold text-slate-700"
          >
            Message (5–280 chars)
          </label>
          <textarea
            id="announcement-message"
            rows={2}
            maxLength={280}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share rate updates, new tools, or maintenance windows..."
            className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="announcement-start"
              className="block text-xs font-semibold text-slate-700"
            >
              Start date (optional)
            </label>
            <input
              id="announcement-start"
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
            />
          </div>

          <div>
            <label
              htmlFor="announcement-end"
              className="block text-xs font-semibold text-slate-700"
            >
              End date (optional)
            </label>
            <input
              id="announcement-end"
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button
            type="submit"
            variant="brand"
            loading={saving}
            loadingText="Saving..."
          >
            {editingId ? 'Save Changes' : 'Publish Announcement'}
          </Button>
          {editingId && (
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel Edit
            </Button>
          )}
        </div>
      </form>

      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            All Announcements ({items.length})
          </h3>

          <div className="flex items-center gap-1.5">
            {(
              [
                { value: 'ALL', label: `All (${items.length})` },
                {
                  value: 'ACTIVE',
                  label: `Active (${items.filter((item) => item.isActive).length})`,
                },
                {
                  value: 'INACTIVE',
                  label: `Inactive (${items.filter((item) => !item.isActive).length})`,
                },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === option.value
                    ? 'bg-[#155eef] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-3 space-y-3">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-slate-50"
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
            <div className="mx-auto mb-2 h-28 w-28">
              <AdminEmptyCabinetIllustration className="h-full w-full rounded-xl" />
            </div>
            <p className="text-sm font-medium text-slate-500">
              {items.length === 0
                ? 'No announcements created yet.'
                : `No ${statusFilter.toLowerCase()} announcements right now.`}
            </p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
            {visibleItems.map((item) => {
              const style =
                ANNOUNCEMENT_TYPE_STYLES[item.type] ??
                ANNOUNCEMENT_TYPE_STYLES.INFO;
              const isBusy = busyId === item.id;

              return (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${style.badgeClass}`}
                      >
                        {item.type}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                      <p className="truncate text-sm font-bold text-slate-900">
                        {item.title}
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {item.message}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Window: {formatWindowDate(item.startsAt)} →{' '}
                      {formatWindowDate(item.endsAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleActive(item)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      {item.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startEdit(item)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#155eef] transition hover:bg-blue-50 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
    </div>
  );
}
