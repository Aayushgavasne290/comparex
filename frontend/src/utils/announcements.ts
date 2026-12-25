import { useEffect, useState } from 'react';
import {
  AnnouncementItem,
  AnnouncementType,
  fetchActiveAnnouncements,
} from '../api/announcements';
import { RBI_NOTIFICATION_UPDATES } from '../data/rbiGuidelines';

const DISMISS_PREFIX = 'comparex_announcement_dismissed_';
const LAST_SEEN_PREFIX = 'comparex_announcements_seen_';
const ANNOUNCEMENTS_EVENT = 'comparex:announcements-updated';

export const ANNOUNCEMENT_TYPE_STYLES: Record<
  AnnouncementType,
  {
    bannerClass: string;
    iconBgClass: string;
    badgeClass: string;
    label: string;
  }
> = {
  INFO: {
    bannerClass: 'border-blue-200 bg-blue-50 text-blue-950',
    iconBgClass: 'bg-blue-100 text-blue-700',
    badgeClass: 'bg-blue-100 text-blue-700',
    label: 'Info',
  },
  NEW: {
    bannerClass: 'border-green-200 bg-green-50 text-green-950',
    iconBgClass: 'bg-green-100 text-green-700',
    badgeClass: 'bg-green-600 text-white',
    label: 'New',
  },
  WARNING: {
    bannerClass: 'border-amber-200 bg-amber-50 text-amber-950',
    iconBgClass: 'bg-amber-100 text-amber-700',
    badgeClass: 'bg-amber-100 text-amber-800',
    label: 'Warning',
  },
  SUCCESS: {
    bannerClass: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    iconBgClass: 'bg-emerald-100 text-emerald-700',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    label: 'Success',
  },
};

export function isAnnouncementDismissed(id: string): boolean {
  try {
    return localStorage.getItem(`${DISMISS_PREFIX}${id}`) === '1';
  } catch {
    return false;
  }
}

export function dismissAnnouncement(id: string): void {
  try {
    localStorage.setItem(`${DISMISS_PREFIX}${id}`, '1');
  } catch {
    // Ignore storage errors in restricted environments.
  }
  notifyAnnouncementsUpdated();
}

export function getLastSeenAnnouncementsAt(userId: string): number {
  try {
    const raw = localStorage.getItem(`${LAST_SEEN_PREFIX}${userId}`);
    if (!raw) return 0;
    const ms = Number(raw);
    return Number.isFinite(ms) ? ms : 0;
  } catch {
    return 0;
  }
}

export function markAnnouncementsSeen(
  userId: string,
  timestampMs: number = Date.now(),
): void {
  try {
    localStorage.setItem(`${LAST_SEEN_PREFIX}${userId}`, String(timestampMs));
  } catch {
    // Ignore storage errors in restricted environments.
  }
  notifyAnnouncementsUpdated();
}

export function notifyAnnouncementsUpdated(): void {
  window.dispatchEvent(new Event(ANNOUNCEMENTS_EVENT));
}

export function formatRelativeTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Recently';
  }

  const diffSeconds = Math.max(
    0,
    Math.floor((Date.now() - parsed.getTime()) / 1000),
  );

  if (diffSeconds < 60) {
    return 'Just now';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return diffMinutes === 1 ? '1 min ago' : `${diffMinutes} mins ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays < 30) {
    return `${diffDays} days ago`;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function mergeWithRbiUpdates(apiItems: AnnouncementItem[]): AnnouncementItem[] {
  const seenTitles = new Set<string>();
  const merged: AnnouncementItem[] = [];

  for (const item of [...apiItems, ...RBI_NOTIFICATION_UPDATES]) {
    const key = item.title.trim().toLowerCase();
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    merged.push(item);
  }

  return merged
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 10);
}

export function useActiveAnnouncements() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const items = await fetchActiveAnnouncements();
        if (active) {
          setAnnouncements(mergeWithRbiUpdates(items));
        }
      } catch {
        // Keep curated RBI alerts visible without crashing when API is down.
        if (active) {
          setAnnouncements(mergeWithRbiUpdates([]));
        }
      }
    };

    load();

    const handleRefresh = () => {
      setRevision((prev) => prev + 1);
      load();
    };

    window.addEventListener(ANNOUNCEMENTS_EVENT, handleRefresh);
    return () => {
      active = false;
      window.removeEventListener(ANNOUNCEMENTS_EVENT, handleRefresh);
    };
  }, []);

  return { announcements, revision };
}
