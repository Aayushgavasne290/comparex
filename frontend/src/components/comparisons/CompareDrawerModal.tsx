import { useEffect } from 'react';

export interface CompareColumnItem {
  id: string;
  name: string;
  subtitle?: string;
  badge?: string;
  metrics: Array<{ label: string; value: string; highlight?: boolean }>;
}

interface CompareDrawerBarProps {
  selectedItems: CompareColumnItem[];
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CompareSelectionBar({
  selectedItems,
  onClear,
  onOpenCompare,
}: CompareDrawerBarProps) {
  if (selectedItems.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[94%] max-w-2xl -translate-x-1/2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-[#0f172a] px-4 py-3 text-white shadow-2xl">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#155eef] px-2.5 py-0.5 text-[11px] font-bold">
            Compare {selectedItems.length}/3
          </span>
          <p className="truncate text-xs text-slate-200">
            {selectedItems.map((item) => item.name).join(' vs ')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={selectedItems.length < 2}
            onClick={onOpenCompare}
            className="rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            {selectedItems.length < 2
              ? 'Select 1 more'
              : 'Compare Side-by-Side'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CompareDrawerModalProps {
  open: boolean;
  title: string;
  items: CompareColumnItem[];
  onRemoveItem: (id: string) => void;
  onClose: () => void;
}

export function CompareDrawerModal({
  open,
  title,
  items,
  onRemoveItem,
  onClose,
}: CompareDrawerModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || items.length < 2) return null;

  const metricLabels = items[0].metrics.map((m) => m.label);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-[22px] border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#155eef]">
              Side-by-Side Compare
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="w-36 py-3 pr-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Metric
                </th>
                {items.map((item) => (
                  <th key={item.id} className="px-3 py-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {item.badge && (
                          <span className="mb-1 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#155eef]">
                            {item.badge}
                          </span>
                        )}
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </p>
                        {item.subtitle && (
                          <p className="text-[11px] font-medium text-slate-500">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name} from compare`}
                        onClick={() => onRemoveItem(item.id)}
                        className="rounded-md px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      >
                        ✕
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              {metricLabels.map((label, rowIdx) => (
                <tr key={label}>
                  <td className="py-3 pr-3 text-xs font-semibold text-slate-500">
                    {label}
                  </td>
                  {items.map((item) => {
                    const metric = item.metrics[rowIdx];
                    return (
                      <td
                        key={`${item.id}-${label}`}
                        className={`px-3 py-3 text-sm tabular-nums ${
                          metric?.highlight
                            ? 'font-bold text-emerald-700 dark:text-emerald-400'
                            : 'font-semibold text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {metric?.value ?? '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
