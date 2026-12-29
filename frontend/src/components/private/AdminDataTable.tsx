import { ReactNode, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortValue?: (row: T) => string | number | boolean | null | undefined;
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => ReactNode;
}

export interface DataTableFilter<T> {
  id: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  matches: (row: T, selectedValue: string) => boolean;
}

interface AdminDataTableProps<T> {
  title: string;
  subtitle?: string;
  rows: T[];
  rowKey: (row: T) => string;
  columns: DataTableColumn<T>[];
  searchPlaceholder?: string;
  searchText?: (row: T) => string;
  filters?: DataTableFilter<T>[];
  defaultSortKey?: string;
  defaultSortDir?: 'ASC' | 'DESC';
  minWidthClass?: string;
  emptyMessage?: string;
  onExportCsv?: () => void;
  exportLabel?: string;
  headerActions?: ReactNode;
  afterHeader?: ReactNode;
}

function compareValues(
  a: string | number | boolean | null | undefined,
  b: string | number | boolean | null | undefined,
): number {
  if (a === b) return 0;
  if (a === null || a === undefined || a === '') return -1;
  if (b === null || b === undefined || b === '') return 1;
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export function AdminDataTable<T>({
  title,
  subtitle,
  rows,
  rowKey,
  columns,
  searchPlaceholder = 'Search rows...',
  searchText,
  filters = [],
  defaultSortKey,
  defaultSortDir = 'DESC',
  minWidthClass = 'min-w-[840px]',
  emptyMessage = 'No records match your filters.',
  onExportCsv,
  exportLabel = 'Export CSV',
  headerActions,
  afterHeader,
}: AdminDataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey ?? null);
  const [sortDir, setSortDir] = useState<'ASC' | 'DESC'>(defaultSortDir);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (query && searchText) {
        if (!searchText(row).toLowerCase().includes(query)) {
          return false;
        }
      }
      for (const filter of filters) {
        const selected = filterValues[filter.id] ?? 'ALL';
        if (selected !== 'ALL' && !filter.matches(row, selected)) {
          return false;
        }
      }
      return true;
    });

    if (!sortKey) {
      return filtered;
    }

    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) {
      return filtered;
    }

    const accessor = col.sortValue;
    return [...filtered].sort((left, right) => {
      const base = compareValues(accessor(left), accessor(right));
      return sortDir === 'ASC' ? base : -base;
    });
  }, [rows, search, searchText, filters, filterValues, sortKey, sortDir, columns]);

  const totalCount = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedRows = filteredAndSorted.slice(startIdx, startIdx + pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortKey(key);
      setSortDir('ASC');
    }
    setPage(1);
  };

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
              {totalCount === rows.length
                ? `${rows.length} rows`
                : `${totalCount} of ${rows.length} rows`}
            </span>
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onExportCsv && (
            <Button
              type="button"
              variant="secondary"
              onClick={onExportCsv}
              className="rounded-xl px-3.5 py-2 text-xs"
            >
              {exportLabel}
            </Button>
          )}
          {headerActions}
        </div>
      </div>

      {afterHeader}

      {(searchText || filters.length > 0) && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {searchText && (
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="min-w-[210px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#0b4ef6] focus:outline-none"
            />
          )}

          {filters.map((filter) => (
            <select
              key={filter.id}
              aria-label={filter.label}
              value={filterValues[filter.id] ?? 'ALL'}
              onChange={(e) => {
                const value = e.target.value;
                setFilterValues((prev) => ({ ...prev, [filter.id]: value }));
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700"
            >
              <option value="ALL">{filter.label}: All</option>
              {filter.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className={`w-full ${minWidthClass} border-collapse text-left text-xs`}>
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const arrow = isSorted ? (sortDir === 'ASC' ? ' ↑' : ' ↓') : '';
                return (
                  <th
                    key={col.key}
                    className={col.headerClassName ?? 'px-3 py-2.5 font-semibold first:pl-0 last:pr-0'}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-0.5 hover:text-slate-900"
                      >
                        <span>{col.label}</span>
                        {arrow && <span className="text-[#0b4ef6]">{arrow}</span>}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pagedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-8 text-center text-slate-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pagedRows.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-slate-50/70">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={col.cellClassName ?? 'px-3 py-2.5 first:pl-0 last:pr-0'}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <span>
          {totalCount === 0
            ? 'Showing 0 rows'
            : `Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, totalCount)} of ${totalCount} rows (Page ${safePage} of ${totalPages})`}
        </span>

        <div className="flex items-center gap-2">
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700"
          >
            {[10, 15, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="secondary"
            disabled={safePage <= 1}
            onClick={() => setPage(Math.max(1, safePage - 1))}
            className="rounded-lg px-3 py-1.5 text-xs"
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={safePage >= totalPages}
            onClick={() => setPage(Math.min(totalPages, safePage + 1))}
            className="rounded-lg px-3 py-1.5 text-xs"
          >
            Next
          </Button>
        </div>
      </div>
    </Card>
  );
}
