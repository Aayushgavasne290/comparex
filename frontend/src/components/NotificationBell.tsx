import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ANNOUNCEMENT_TYPE_STYLES,
  formatRelativeTime,
  getLastSeenAnnouncementsAt,
  markAnnouncementsSeen,
  useActiveAnnouncements,
} from '../utils/announcements';
import { AnnouncementTypeIcon } from './AnnouncementIcon';
import { NotificationsClearIllustration } from './illustrations/FlowStateIllustrations';

interface NotificationBellProps {
  userId: string;
  align?: 'right' | 'left';
  inlineListOnMobile?: boolean;
}

type BellFilter = 'ALL' | 'RBI' | 'UNREAD';

export function NotificationBell({
  userId,
  align = 'right',
  inlineListOnMobile = false,
}: NotificationBellProps) {
  const { announcements, revision } = useActiveAnnouncements();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<BellFilter>('ALL');
  const [lastSeenAt, setLastSeenAt] = useState<number>(() =>
    getLastSeenAnnouncementsAt(userId),
  );
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLastSeenAt(getLastSeenAnnouncementsAt(userId));
  }, [userId, revision]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const unreadCount = useMemo(
    () =>
      announcements.filter((item) => {
        const createdMs = new Date(item.createdAt).getTime();
        return !Number.isNaN(createdMs) && createdMs > lastSeenAt;
      }).length,
    [announcements, lastSeenAt],
  );

  const visibleAnnouncements = useMemo(() => {
    if (filter === 'RBI') {
      return announcements.filter((item) => item.id.startsWith('rbi-'));
    }
    if (filter === 'UNREAD') {
      return announcements.filter((item) => {
        const createdMs = new Date(item.createdAt).getTime();
        return !Number.isNaN(createdMs) && createdMs > lastSeenAt;
      });
    }
    return announcements;
  }, [announcements, filter, lastSeenAt]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      setFilter('ALL');
      const now = Date.now();
      setLastSeenAt(now);
      markAnnouncementsSeen(userId, now);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        onClick={handleToggle}
        className={`relative flex items-center gap-2 border bg-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
          inlineListOnMobile
            ? 'w-full justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700'
            : 'h-9 w-9 justify-center rounded-full'
        } ${
          open
            ? 'border-[#155eef]/50 ring-2 ring-[#155eef]/10'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <span className="flex items-center gap-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 text-slate-600"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>

          {inlineListOnMobile && <span>Notifications</span>}
        </span>

        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className={`${
              inlineListOnMobile
                ? 'rounded-full bg-[#155eef] px-2 py-0.5 text-[10px] font-bold text-white'
                : 'absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#155eef] px-1 text-[10px] font-bold text-white ring-2 ring-white'
            }`}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Recent announcements"
          className={`${
            inlineListOnMobile
              ? 'mt-2 w-full rounded-2xl border border-slate-200/90 bg-white p-3 shadow-md'
              : `absolute ${
                  align === 'right' ? 'right-0' : 'left-0'
                } z-40 mt-2.5 w-80 max-w-[calc(100vw-2rem)] sm:w-96 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xl shadow-slate-900/10`
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-1 pb-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Notifications
            </p>
            <span className="text-[11px] font-medium text-slate-400">
              {announcements.length > 0
                ? `${announcements.length} active`
                : 'All read'}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-1.5 px-1">
            {(
              [
                { value: 'ALL', label: 'All' },
                { value: 'RBI', label: 'RBI Alerts' },
                { value: 'UNREAD', label: 'Unread' },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  filter === option.value
                    ? 'bg-[#155eef] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {unreadCount === 0 && visibleAnnouncements.length > 0 && (
            <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-2.5 py-1.5">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white p-0.5">
                <NotificationsClearIllustration className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-900">
                  You&apos;re all caught up
                </p>
                <p className="text-[11px] text-emerald-700">
                  Showing your latest RBI &amp; platform updates.
                </p>
              </div>
            </div>
          )}

          {visibleAnnouncements.length === 0 ? (
            <div className="px-3 py-5 text-center">
              <div className="mx-auto mb-2 h-24 w-24">
                <NotificationsClearIllustration className="h-full w-full" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {filter === 'UNREAD'
                  ? 'No unread notifications right now.'
                  : 'No new announcements right now.'}
              </p>
            </div>
          ) : (
            <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {visibleAnnouncements.map((item) => {
                const style =
                  ANNOUNCEMENT_TYPE_STYLES[item.type] ??
                  ANNOUNCEMENT_TYPE_STYLES.INFO;

                return (
                  <li key={item.id} className="py-2.5 first:pt-1 last:pb-1">
                    <div className="flex items-start gap-3 rounded-xl px-1.5 py-1">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.iconBgClass}`}
                      >
                        <AnnouncementTypeIcon
                          type={item.type}
                          className="h-4 w-4"
                        />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex min-w-0 items-center gap-1.5">
                            {item.id.startsWith('rbi-') && (
                              <span className="shrink-0 rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#155eef]">
                                RBI
                              </span>
                            )}
                            {item.id.startsWith('feature-') && (
                              <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700">
                                Credit Tip
                              </span>
                            )}
                            <p className="truncate text-xs font-bold text-slate-900">
                              {item.title}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] font-medium text-slate-400">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          {item.message}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-2 border-t border-slate-100 pt-2 text-center">
            <Link
              to="/dashboard#rbi-guidelines"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#155eef] hover:underline"
            >
              View RBI rules &amp; consumer guidelines →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
