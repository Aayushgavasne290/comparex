import { useState } from 'react';
import {
  ANNOUNCEMENT_TYPE_STYLES,
  dismissAnnouncement,
  isAnnouncementDismissed,
  useActiveAnnouncements,
} from '../utils/announcements';
import { AnnouncementTypeIcon } from './AnnouncementIcon';

export function AnnouncementBanner() {
  const { announcements } = useActiveAnnouncements();
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  const newest = announcements[0] ?? null;
  if (!newest || newest.id === dismissedId || isAnnouncementDismissed(newest.id)) {
    return null;
  }

  const style = ANNOUNCEMENT_TYPE_STYLES[newest.type] ?? ANNOUNCEMENT_TYPE_STYLES.INFO;

  return (
    <div
      role="region"
      aria-label="Site announcement"
      className={`border-b ${style.bannerClass}`}
    >
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 py-2.5 sm:items-center sm:px-6">
        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
          <span
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:mt-0 ${style.iconBgClass}`}
          >
            <AnnouncementTypeIcon type={newest.type} className="h-4 w-4" />
          </span>

          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 break-words text-xs sm:text-sm">
            {newest.type === 'NEW' && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style.badgeClass}`}
              >
                New
              </span>
            )}
            <span className="font-semibold">{newest.title}:</span>
            <span className="opacity-90">{newest.message}</span>
          </div>
        </div>

        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            setDismissedId(newest.id);
            dismissAnnouncement(newest.id);
          }}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg opacity-70 transition hover:bg-black/5 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-4 w-4"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
