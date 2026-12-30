import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ComparisonToolType,
  deleteMySavedComparison,
  fetchMySavedComparisons,
  saveComparisonSnapshot,
  SavedComparisonRecord,
} from '../../api/comparisons';
import { useAuth } from '../../context/AuthContext';
import { extractApiErrorMessage } from '../../utils/validation';

interface SaveShareWidgetProps {
  tool: ComparisonToolType;
  defaultTitle: string;
  inputSummary: Record<string, string | number | boolean | null>;
  resultSummary: Array<Record<string, string | number | boolean | null>>;
  disabled?: boolean;
}

export function SaveShareWidget({
  tool,
  defaultTitle,
  inputSummary,
  resultSummary,
  disabled = false,
}: SaveShareWidgetProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState(defaultTitle);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedList, setSavedList] = useState<SavedComparisonRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  useEffect(() => {
    setTitle(defaultTitle);
  }, [defaultTitle]);

  const loadSavedList = useCallback(async () => {
    if (!user) return;
    setLoadingList(true);
    try {
      const items = await fetchMySavedComparisons();
      setSavedList(items.filter((i) => i.tool === tool));
    } catch {
      // Ignore silent history fetch errors.
    } finally {
      setLoadingList(false);
    }
  }, [user, tool]);

  useEffect(() => {
    if (historyOpen) {
      void loadSavedList();
    }
  }, [historyOpen, loadSavedList]);

  const handleSaveAndShare = async () => {
    if (!user || disabled || resultSummary.length === 0) return;
    setSaving(true);
    setError(null);
    setCopied(false);

    try {
      const created = await saveComparisonSnapshot({
        tool,
        title: title.trim() || defaultTitle,
        inputSummary,
        resultSummary: resultSummary.slice(0, 6),
      });
      const url = `${window.location.origin}/shared/${created.shareToken}`;
      setShareUrl(url);
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      } catch {
        setCopied(false);
      }
      if (historyOpen) {
        void loadSavedList();
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to save comparison right now.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMySavedComparison(id);
      setSavedList((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // Ignore delete error.
    }
  };

  if (!user) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
        <span>
          Want to save this comparison or share a snapshot link?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#155eef] hover:underline"
          >
            Sign in
          </Link>{' '}
          to save &amp; copy share links.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor={`save-title-${tool}`} className="sr-only">
            Snapshot name
          </label>
          <input
            id={`save-title-${tool}`}
            type="text"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Comparison snapshot title"
            className="w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#155eef] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#155eef]/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="button"
            disabled={saving || disabled || resultSummary.length === 0}
            onClick={() => void handleSaveAndShare()}
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#155eef] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0940d1] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save & Copy Share Link'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setHistoryOpen((prev) => !prev)}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {historyOpen ? 'Hide Saved' : 'Saved Comparisons'}
        </button>
      </div>

      {error && (
        <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>
      )}

      {shareUrl && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-emerald-800 dark:text-emerald-300">
              {copied ? 'Share link copied: ' : 'Share link ready: '}
            </span>
            <Link
              to={new URL(shareUrl).pathname}
              className="break-all font-medium text-[#155eef] underline"
            >
              {shareUrl}
            </Link>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyUrl(shareUrl)}
            className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      {historyOpen && (
        <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          {loadingList ? (
            <div className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ) : savedList.length === 0 ? (
            <p className="text-xs text-slate-500">
              No saved {tool} comparisons yet. Click &ldquo;Save &amp; Copy Share Link&rdquo; above to keep one.
            </p>
          ) : (
            <ul className="space-y-2">
              {savedList.map((item) => {
                const url = `${window.location.origin}/shared/${item.shareToken}`;
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/70"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        · {item.resultSummary.length} offers
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/shared/${item.shareToken}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#155eef] hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(url)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Copy Link
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="rounded-lg px-2 py-1 font-medium text-rose-600 hover:bg-rose-50"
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
      )}
    </div>
  );
}
