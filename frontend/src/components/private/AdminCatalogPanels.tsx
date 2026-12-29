import { FormEvent, useState } from 'react';
import {
  AdminBankRecord,
  AdminCardRecord,
  AdminFdRecord,
  AdminLoanRecord,
  BankInstitutionType,
  deactivateAdminBank,
  deactivateAdminCard,
  deactivateAdminFdProduct,
  deactivateAdminLoanProduct,
  downloadAdminCsv,
  FdCategoryType,
  LoanTypeValue,
  restoreAdminBank,
  restoreAdminCard,
  restoreAdminFdProduct,
  restoreAdminLoanProduct,
  saveAdminBank,
  saveAdminCard,
  saveAdminFdProduct,
  saveAdminLoanProduct,
  uploadAdminImage,
} from '../../api/admin';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import {
  BulkRateUpdateModal,
  CsvRateImportModal,
} from './AdminBulkImportModals';
import { AdminDataTable, DataTableColumn } from './AdminDataTable';

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

function formatDateCell(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isExpired(expiresAt: string | null): boolean {
  return Boolean(expiresAt && new Date(expiresAt) <= new Date());
}

interface CatalogProps {
  banks: AdminBankRecord[];
  fdProducts: AdminFdRecord[];
  loanProducts: AdminLoanRecord[];
  cards: AdminCardRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminBanksPanel({
  banks,
  onRefresh,
}: Pick<CatalogProps, 'banks' | 'onRefresh'>) {
  const [editing, setEditing] = useState<Partial<AdminBankRecord> | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<{
    item: AdminBankRecord;
    restore: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await saveAdminBank(
        {
          name: editing.name || '',
          shortName: editing.shortName || editing.name || '',
          institutionType: editing.institutionType || 'PRIVATE_BANK',
          ratingLabel: editing.ratingLabel || null,
          logoPath: editing.logoPath || null,
          officialUrl: editing.officialUrl || null,
          sourceUrl: editing.sourceUrl || null,
          isActive: editing.isActive ?? true,
          lastVerified: editing.lastVerified || null,
        },
        editing.id,
      );
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save bank.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<AdminBankRecord>[] = [
    {
      key: 'name',
      label: 'Bank',
      sortValue: (b) => b.name,
      cellClassName: 'py-2.5 pr-3',
      render: (b) => (
        <div>
          <p className="font-semibold text-slate-900">{b.name}</p>
          {b.sourceUrl && (
            <p className="max-w-[220px] truncate text-[11px] text-slate-400">
              {b.sourceUrl}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'institutionType',
      label: 'Type',
      sortValue: (b) => b.institutionType,
      cellClassName: 'px-3 py-2.5 text-slate-700',
      render: (b) => b.institutionType,
    },
    {
      key: 'ratingLabel',
      label: 'Rating',
      sortValue: (b) => b.ratingLabel ?? '',
      cellClassName: 'px-3 py-2.5 text-slate-600',
      render: (b) => b.ratingLabel || '—',
    },
    {
      key: 'isActive',
      label: 'Status',
      sortValue: (b) => b.isActive,
      render: (b) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            b.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
          }`}
        >
          {b.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'lastUpdated',
      label: 'Last Updated',
      sortValue: (b) => b.lastUpdated,
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (b) => formatDateCell(b.lastUpdated),
    },
    {
      key: 'lastVerified',
      label: 'Last Verified',
      sortValue: (b) => b.lastVerified ?? '',
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (b) => formatDateCell(b.lastVerified),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'py-2.5 pl-3 text-right font-semibold',
      cellClassName: 'py-2.5 pl-3 text-right',
      render: (b) => (
        <div className="flex justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setEditing({ ...b, lastVerified: toDateInputValue(b.lastVerified) });
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            Edit
          </button>
          {b.isActive ? (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: b, restore: false })}
              className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
            >
              Deactivate
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: b, restore: true })}
              className="rounded-lg border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Restore
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Banks & NBFCs (banks)"
        subtitle="Manage partner banks, official links, and verification dates."
        rows={banks}
        rowKey={(b) => b.id}
        columns={columns}
        minWidthClass="min-w-[780px]"
        searchPlaceholder="Search bank name, type, or rating..."
        searchText={(b) => `${b.name} ${b.shortName ?? ''} ${b.institutionType} ${b.ratingLabel ?? ''}`}
        filters={[
          {
            id: 'institutionType',
            label: 'Type',
            options: [
              { value: 'PUBLIC_BANK', label: 'PUBLIC_BANK' },
              { value: 'PRIVATE_BANK', label: 'PRIVATE_BANK' },
              { value: 'NBFC', label: 'NBFC' },
            ],
            matches: (b, val) => b.institutionType === val,
          },
          {
            id: 'status',
            label: 'Status',
            options: [
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
            ],
            matches: (b, val) => (val === 'ACTIVE' ? b.isActive : !b.isActive),
          },
        ]}
        defaultSortKey="name"
        defaultSortDir="ASC"
        onExportCsv={() => downloadAdminCsv('banks')}
        headerActions={
          <Button
            type="button"
            variant="brand"
            onClick={() => {
              setError(null);
              setEditing({ institutionType: 'PRIVATE_BANK', isActive: true });
            }}
            className="rounded-xl px-3.5 py-2 text-xs"
          >
            + Add Bank
          </Button>
        }
        afterHeader={error ? <div className="mt-3"><Alert variant="error">{error}</Alert></div> : undefined}
      />

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{editing.id ? 'Edit Bank' : 'Add Bank'}</h3>
            <form onSubmit={handleSave} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-700">Name *</span>
                  <input required value={editing.name ?? ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Type *</span>
                  <select value={editing.institutionType ?? 'PRIVATE_BANK'} onChange={(e) => setEditing({ ...editing, institutionType: e.target.value as BankInstitutionType })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="PUBLIC_BANK">PUBLIC_BANK</option>
                    <option value="PRIVATE_BANK">PRIVATE_BANK</option>
                    <option value="NBFC">NBFC</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Rating / Label</span>
                  <input value={editing.ratingLabel ?? ''} onChange={(e) => setEditing({ ...editing, ratingLabel: e.target.value })} placeholder="DICGC Insured / ICRA AA+" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Last Verified Date</span>
                  <input type="date" value={toDateInputValue(editing.lastVerified ?? null)} onChange={(e) => setEditing({ ...editing, lastVerified: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold text-slate-700">Official URL</span>
                <input type="url" value={editing.officialUrl ?? ''} onChange={(e) => setEditing({ ...editing, officialUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Source URL</span>
                <input type="url" value={editing.sourceUrl ?? ''} onChange={(e) => setEditing({ ...editing, sourceUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3">
                <span className="block font-semibold text-slate-700">
                  Bank Logo (PNG, JPG, WebP · max 2 MB)
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {editing.logoPath && (
                    <img
                      src={resolveMediaUrl(editing.logoPath) || editing.logoPath}
                      alt="Bank logo preview"
                      className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingLogo}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setError(null);
                      setUploadingLogo(true);
                      try {
                        const res = await uploadAdminImage(file);
                        setEditing((prev) => (prev ? { ...prev, logoPath: res.url } : prev));
                      } catch (err) {
                        setError(extractApiErrorMessage(err, 'Logo upload failed.'));
                      } finally {
                        setUploadingLogo(false);
                      }
                    }}
                    className="flex-1 text-xs text-slate-600"
                  />
                </div>
                <input
                  type="text"
                  value={editing.logoPath ?? ''}
                  onChange={(e) => setEditing({ ...editing, logoPath: e.target.value })}
                  placeholder="/logos/hdfc.svg or uploaded /uploads/media/..."
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 pt-1 font-semibold text-slate-700">
                <input type="checkbox" checked={editing.isActive ?? true} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
                Active in public comparisons
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="secondary" onClick={() => setEditing(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
                <Button type="submit" variant="brand" loading={saving} loadingText="Saving..." className="rounded-xl px-4 py-2 text-xs">Save Bank</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
      {confirmToggle && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-sm p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Confirm Bank Update</h3>
            <p className="mt-2 text-xs text-slate-600">
              {confirmToggle.restore
                ? `Restore ${confirmToggle.item.name} on public comparisons?`
                : `Deactivate ${confirmToggle.item.name}? Associated offers will stop showing until restored.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirmToggle(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
              <Button
                type="button"
                variant="brand"
                onClick={async () => {
                  const current = confirmToggle;
                  setConfirmToggle(null);
                  if (current.restore) await restoreAdminBank(current.item.id);
                  else await deactivateAdminBank(current.item.id);
                  await onRefresh();
                }}
                className="rounded-xl px-4 py-2 text-xs"
              >
                Confirm
              </Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

export function AdminFdPanel({
  banks,
  fdProducts,
  onRefresh,
}: Pick<CatalogProps, 'banks' | 'fdProducts' | 'onRefresh'>) {
  const [editing, setEditing] = useState<
    (Partial<AdminFdRecord> & { bankId?: string }) | null
  >(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<{
    item: AdminFdRecord;
    restore: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await saveAdminFdProduct(
        {
          bankId: editing.bankId || editing.bank?.id || banks[0]?.id,
          category: editing.category || 'REGULAR',
          minTenureMonths: Number(editing.minTenureMonths),
          maxTenureMonths: Number(editing.maxTenureMonths),
          slabLabel: editing.slabLabel || null,
          interestRate: Number(editing.interestRate),
          compoundingPerYear: Number(editing.compoundingPerYear ?? 4),
          isActive: editing.isActive ?? true,
          lastVerified: editing.lastVerified || null,
          sourceUrl: editing.sourceUrl || null,
          expiresAt: editing.expiresAt || null,
        },
        editing.id,
      );
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save FD rate.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<AdminFdRecord>[] = [
    {
      key: 'bank',
      label: 'Bank',
      sortValue: (f) => f.bank?.name ?? '',
      cellClassName: 'py-2.5 pr-3 font-semibold text-slate-900',
      render: (f) => f.bank?.name,
    },
    {
      key: 'category',
      label: 'Category',
      sortValue: (f) => f.category,
      cellClassName: 'px-3 py-2.5 text-slate-700',
      render: (f) => f.category,
    },
    {
      key: 'minTenureMonths',
      label: 'Tenure',
      sortValue: (f) => f.minTenureMonths,
      cellClassName: 'px-3 py-2.5 text-slate-600 whitespace-nowrap',
      render: (f) => `${f.minTenureMonths}–${f.maxTenureMonths}m`,
    },
    {
      key: 'interestRate',
      label: 'Rate',
      sortValue: (f) => f.interestRate,
      cellClassName: 'px-3 py-2.5 font-bold tabular-nums text-emerald-700',
      render: (f) => `${f.interestRate.toFixed(2)}%`,
    },
    {
      key: 'status',
      label: 'Status',
      sortValue: (f) => (f.isActive && !isExpired(f.expiresAt) ? 1 : 0),
      render: (f) => {
        const expired = isExpired(f.expiresAt);
        return (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              f.isActive && !expired
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {!f.isActive ? 'Inactive' : expired ? 'Expired' : 'Active'}
          </span>
        );
      },
    },
    {
      key: 'lastUpdated',
      label: 'Updated',
      sortValue: (f) => f.lastUpdated,
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (f) => formatDateCell(f.lastUpdated),
    },
    {
      key: 'lastVerified',
      label: 'Verified',
      sortValue: (f) => f.lastVerified ?? '',
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (f) => formatDateCell(f.lastVerified),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'py-2.5 pl-3 text-right font-semibold',
      cellClassName: 'py-2.5 pl-3 text-right',
      render: (f) => (
        <div className="flex justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setEditing({
                ...f,
                bankId: f.bank.id,
                lastVerified: toDateInputValue(f.lastVerified),
                expiresAt: toDateInputValue(f.expiresAt),
              });
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            Edit
          </button>
          {f.isActive && !isExpired(f.expiresAt) ? (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: f, restore: false })}
              className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
            >
              Deactivate
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: f, restore: true })}
              className="rounded-lg border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Restore
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="FD Rates & Tenures (fd_products)"
        subtitle="Edits reflect immediately on the public FD comparison page."
        rows={fdProducts}
        rowKey={(f) => f.id}
        columns={columns}
        minWidthClass="min-w-[840px]"
        searchPlaceholder="Search bank, category, or slab label..."
        searchText={(f) => `${f.bank?.name ?? ''} ${f.category} ${f.slabLabel ?? ''} ${f.interestRate}`}
        filters={[
          {
            id: 'category',
            label: 'Category',
            options: [
              { value: 'REGULAR', label: 'REGULAR' },
              { value: 'SENIOR', label: 'SENIOR' },
            ],
            matches: (f, val) => f.category === val,
          },
          {
            id: 'status',
            label: 'Status',
            options: [
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive / Expired' },
            ],
            matches: (f, val) =>
              val === 'ACTIVE'
                ? f.isActive && !isExpired(f.expiresAt)
                : !f.isActive || isExpired(f.expiresAt),
          },
        ]}
        defaultSortKey="interestRate"
        defaultSortDir="DESC"
        onExportCsv={() => downloadAdminCsv('fd-products')}
        headerActions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={banks.length === 0}
              onClick={() => setShowBulkModal(true)}
              className="rounded-xl px-3 py-2 text-xs"
            >
              Bulk Update
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={banks.length === 0}
              onClick={() => setShowImportModal(true)}
              className="rounded-xl px-3 py-2 text-xs"
            >
              Import CSV
            </Button>
            <Button
              type="button"
              variant="brand"
              disabled={banks.length === 0}
              onClick={() => {
                setError(null);
                setEditing({
                  bankId: banks[0]?.id,
                  category: 'REGULAR',
                  minTenureMonths: 12,
                  maxTenureMonths: 24,
                  interestRate: 7.0,
                  compoundingPerYear: 4,
                  isActive: true,
                });
              }}
              className="rounded-xl px-3.5 py-2 text-xs"
            >
              + Add FD Slab
            </Button>
          </div>
        }
        afterHeader={
          error ? (
            <div className="mt-3"><Alert variant="error">{error}</Alert></div>
          ) : notice ? (
            <div className="mt-3"><Alert variant="success">{notice}</Alert></div>
          ) : undefined
        }
      />

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{editing.id ? 'Edit FD Rate Slab' : 'Add FD Rate Slab'}</h3>
            <form onSubmit={handleSave} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-700">Bank *</span>
                  <select value={editing.bankId ?? ''} onChange={(e) => setEditing({ ...editing, bankId: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Category *</span>
                  <select value={editing.category ?? 'REGULAR'} onChange={(e) => setEditing({ ...editing, category: e.target.value as FdCategoryType })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="REGULAR">REGULAR</option>
                    <option value="SENIOR">SENIOR</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Min Months *</span>
                  <input type="number" min={1} max={120} required value={editing.minTenureMonths ?? 12} onChange={(e) => setEditing({ ...editing, minTenureMonths: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Max Months *</span>
                  <input type="number" min={1} max={120} required value={editing.maxTenureMonths ?? 24} onChange={(e) => setEditing({ ...editing, maxTenureMonths: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Interest Rate (%) *</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.interestRate ?? 7} onChange={(e) => setEditing({ ...editing, interestRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Slab Label</span>
                  <input value={editing.slabLabel ?? ''} onChange={(e) => setEditing({ ...editing, slabLabel: e.target.value })} placeholder="e.g. 24–35 months" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Last Verified</span>
                  <input type="date" value={toDateInputValue(editing.lastVerified ?? null)} onChange={(e) => setEditing({ ...editing, lastVerified: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Expires At</span>
                  <input type="date" value={toDateInputValue(editing.expiresAt ?? null)} onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold text-slate-700">Source URL</span>
                <input type="url" value={editing.sourceUrl ?? ''} onChange={(e) => setEditing({ ...editing, sourceUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input type="checkbox" checked={editing.isActive ?? true} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
                Active on FD comparison page
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="secondary" onClick={() => setEditing(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
                <Button type="submit" variant="brand" loading={saving} loadingText="Saving..." className="rounded-xl px-4 py-2 text-xs">Save FD Rate</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
      {confirmToggle && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-sm p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Confirm FD Slab Update</h3>
            <p className="mt-2 text-xs text-slate-600">
              {confirmToggle.restore
                ? `Restore ${confirmToggle.item.bank?.name} (${confirmToggle.item.category}) FD slab?`
                : `Deactivate ${confirmToggle.item.bank?.name} (${confirmToggle.item.category}) FD slab?`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirmToggle(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
              <Button
                type="button"
                variant="brand"
                onClick={async () => {
                  const current = confirmToggle;
                  setConfirmToggle(null);
                  if (current.restore) await restoreAdminFdProduct(current.item.id);
                  else await deactivateAdminFdProduct(current.item.id);
                  await onRefresh();
                }}
                className="rounded-xl px-4 py-2 text-xs"
              >
                Confirm
              </Button>
            </div>
          </Card>
        </div>
      )}

      {showBulkModal && (
        <BulkRateUpdateModal
          productType="FD"
          banks={banks}
          onClose={() => setShowBulkModal(false)}
          onSuccess={async (msg) => {
            setNotice(msg);
            await onRefresh();
          }}
        />
      )}

      {showImportModal && (
        <CsvRateImportModal
          target="FD"
          onClose={() => setShowImportModal(false)}
          onSuccess={async (msg) => {
            setNotice(msg);
            await onRefresh();
          }}
        />
      )}
    </>
  );
}

export function AdminLoansPanel({
  banks,
  loanProducts,
  onRefresh,
}: Pick<CatalogProps, 'banks' | 'loanProducts' | 'onRefresh'>) {
  const [editing, setEditing] = useState<
    (Partial<AdminLoanRecord> & { bankId?: string }) | null
  >(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<{
    item: AdminLoanRecord;
    restore: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await saveAdminLoanProduct(
        {
          bankId: editing.bankId || editing.bank?.id || banks[0]?.id,
          loanType: editing.loanType || 'HOME',
          minAmount: Number(editing.minAmount),
          maxAmount: Number(editing.maxAmount),
          minTenureMonths: Number(editing.minTenureMonths),
          maxTenureMonths: Number(editing.maxTenureMonths),
          interestRate: Number(editing.interestRate),
          processingFeePercent: Number(editing.processingFeePercent),
          processingFeeFixed: Number(editing.processingFeeFixed),
          minCibilScore: Number(editing.minCibilScore),
          isActive: editing.isActive ?? true,
          lastVerified: editing.lastVerified || null,
          sourceUrl: editing.sourceUrl || null,
          expiresAt: editing.expiresAt || null,
        },
        editing.id,
      );
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save loan product.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<AdminLoanRecord>[] = [
    {
      key: 'bank',
      label: 'Bank',
      sortValue: (l) => l.bank?.name ?? '',
      cellClassName: 'py-2.5 pr-3 font-semibold text-slate-900',
      render: (l) => l.bank?.name,
    },
    {
      key: 'loanType',
      label: 'Category',
      sortValue: (l) => l.loanType,
      cellClassName: 'px-3 py-2.5 text-slate-700',
      render: (l) => l.loanType,
    },
    {
      key: 'interestRate',
      label: 'Rate',
      sortValue: (l) => l.interestRate,
      cellClassName: 'px-3 py-2.5 font-bold tabular-nums text-emerald-700',
      render: (l) => `${l.interestRate.toFixed(2)}%`,
    },
    {
      key: 'fees',
      label: 'Fees',
      sortValue: (l) => l.processingFeeFixed,
      cellClassName: 'px-3 py-2.5 text-slate-600 whitespace-nowrap',
      render: (l) => `${l.processingFeePercent}% + ₹${l.processingFeeFixed}`,
    },
    {
      key: 'minCibilScore',
      label: 'CIBIL',
      sortValue: (l) => l.minCibilScore,
      cellClassName: 'px-3 py-2.5 text-slate-600',
      render: (l) => `${l.minCibilScore}+`,
    },
    {
      key: 'status',
      label: 'Status',
      sortValue: (l) => (l.isActive && !isExpired(l.expiresAt) ? 1 : 0),
      render: (l) => {
        const expired = isExpired(l.expiresAt);
        return (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              l.isActive && !expired
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {!l.isActive ? 'Inactive' : expired ? 'Expired' : 'Active'}
          </span>
        );
      },
    },
    {
      key: 'lastUpdated',
      label: 'Updated',
      sortValue: (l) => l.lastUpdated,
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (l) => formatDateCell(l.lastUpdated),
    },
    {
      key: 'lastVerified',
      label: 'Verified',
      sortValue: (l) => l.lastVerified ?? '',
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (l) => formatDateCell(l.lastVerified),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'py-2.5 pl-3 text-right font-semibold',
      cellClassName: 'py-2.5 pl-3 text-right',
      render: (l) => (
        <div className="flex justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setEditing({
                ...l,
                bankId: l.bank.id,
                lastVerified: toDateInputValue(l.lastVerified),
                expiresAt: toDateInputValue(l.expiresAt),
              });
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            Edit
          </button>
          {l.isActive && !isExpired(l.expiresAt) ? (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: l, restore: false })}
              className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
            >
              Deactivate
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: l, restore: true })}
              className="rounded-lg border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Restore
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Loans & Fees (loan_products)"
        subtitle="Manage loan categories, rates, processing fees, and CIBIL criteria."
        rows={loanProducts}
        rowKey={(l) => l.id}
        columns={columns}
        minWidthClass="min-w-[880px]"
        searchPlaceholder="Search bank, loan category, rate, or CIBIL..."
        searchText={(l) => `${l.bank?.name ?? ''} ${l.loanType} ${l.interestRate} ${l.minCibilScore}`}
        filters={[
          {
            id: 'loanType',
            label: 'Category',
            options: [
              { value: 'HOME', label: 'HOME' },
              { value: 'CAR', label: 'CAR' },
              { value: 'PERSONAL', label: 'PERSONAL' },
              { value: 'EDUCATION', label: 'EDUCATION' },
            ],
            matches: (l, val) => l.loanType === val,
          },
          {
            id: 'status',
            label: 'Status',
            options: [
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive / Expired' },
            ],
            matches: (l, val) =>
              val === 'ACTIVE'
                ? l.isActive && !isExpired(l.expiresAt)
                : !l.isActive || isExpired(l.expiresAt),
          },
        ]}
        defaultSortKey="interestRate"
        defaultSortDir="ASC"
        onExportCsv={() => downloadAdminCsv('loan-products')}
        headerActions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={banks.length === 0}
              onClick={() => setShowBulkModal(true)}
              className="rounded-xl px-3 py-2 text-xs"
            >
              Bulk Update
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={banks.length === 0}
              onClick={() => setShowImportModal(true)}
              className="rounded-xl px-3 py-2 text-xs"
            >
              Import CSV
            </Button>
            <Button
              type="button"
              variant="brand"
              disabled={banks.length === 0}
              onClick={() => {
                setError(null);
                setEditing({
                  bankId: banks[0]?.id,
                  loanType: 'HOME',
                  minAmount: 100000,
                  maxAmount: 50000000,
                  minTenureMonths: 12,
                  maxTenureMonths: 360,
                  interestRate: 8.5,
                  processingFeePercent: 0,
                  processingFeeFixed: 10000,
                  minCibilScore: 700,
                  isActive: true,
                });
              }}
              className="rounded-xl px-3.5 py-2 text-xs"
            >
              + Add Loan
            </Button>
          </div>
        }
        afterHeader={
          error ? (
            <div className="mt-3"><Alert variant="error">{error}</Alert></div>
          ) : notice ? (
            <div className="mt-3"><Alert variant="success">{notice}</Alert></div>
          ) : undefined
        }
      />

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{editing.id ? 'Edit Loan Product' : 'Add Loan Product'}</h3>
            <form onSubmit={handleSave} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-700">Bank *</span>
                  <select value={editing.bankId ?? ''} onChange={(e) => setEditing({ ...editing, bankId: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Category *</span>
                  <select value={editing.loanType ?? 'HOME'} onChange={(e) => setEditing({ ...editing, loanType: e.target.value as LoanTypeValue })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="HOME">HOME</option>
                    <option value="CAR">CAR</option>
                    <option value="PERSONAL">PERSONAL</option>
                    <option value="EDUCATION">EDUCATION</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Interest Rate (%) *</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.interestRate ?? 8.5} onChange={(e) => setEditing({ ...editing, interestRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Min CIBIL (300–900) *</span>
                  <input type="number" min={300} max={900} required value={editing.minCibilScore ?? 700} onChange={(e) => setEditing({ ...editing, minCibilScore: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Fee (%) *</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.processingFeePercent ?? 0} onChange={(e) => setEditing({ ...editing, processingFeePercent: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Fixed Fee (₹) *</span>
                  <input type="number" min={0} required value={editing.processingFeeFixed ?? 0} onChange={(e) => setEditing({ ...editing, processingFeeFixed: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Min Amount *</span>
                  <input type="number" min={0} required value={editing.minAmount ?? 100000} onChange={(e) => setEditing({ ...editing, minAmount: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Max Amount *</span>
                  <input type="number" min={0} required value={editing.maxAmount ?? 50000000} onChange={(e) => setEditing({ ...editing, maxAmount: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Min Tenure (m) *</span>
                  <input type="number" min={1} max={480} required value={editing.minTenureMonths ?? 12} onChange={(e) => setEditing({ ...editing, minTenureMonths: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Max Tenure (m) *</span>
                  <input type="number" min={1} max={480} required value={editing.maxTenureMonths ?? 360} onChange={(e) => setEditing({ ...editing, maxTenureMonths: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Last Verified</span>
                  <input type="date" value={toDateInputValue(editing.lastVerified ?? null)} onChange={(e) => setEditing({ ...editing, lastVerified: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Expires At</span>
                  <input type="date" value={toDateInputValue(editing.expiresAt ?? null)} onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold text-slate-700">Source URL</span>
                <input type="url" value={editing.sourceUrl ?? ''} onChange={(e) => setEditing({ ...editing, sourceUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input type="checkbox" checked={editing.isActive ?? true} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
                Active in loan comparison
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="secondary" onClick={() => setEditing(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
                <Button type="submit" variant="brand" loading={saving} loadingText="Saving..." className="rounded-xl px-4 py-2 text-xs">Save Loan</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
      {confirmToggle && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-sm p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Confirm Loan Update</h3>
            <p className="mt-2 text-xs text-slate-600">
              {confirmToggle.restore
                ? `Restore ${confirmToggle.item.bank?.name} (${confirmToggle.item.loanType}) loan product?`
                : `Deactivate ${confirmToggle.item.bank?.name} (${confirmToggle.item.loanType}) loan product?`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirmToggle(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
              <Button
                type="button"
                variant="brand"
                onClick={async () => {
                  const current = confirmToggle;
                  setConfirmToggle(null);
                  if (current.restore) await restoreAdminLoanProduct(current.item.id);
                  else await deactivateAdminLoanProduct(current.item.id);
                  await onRefresh();
                }}
                className="rounded-xl px-4 py-2 text-xs"
              >
                Confirm
              </Button>
            </div>
          </Card>
        </div>
      )}

      {showBulkModal && (
        <BulkRateUpdateModal
          productType="LOAN"
          banks={banks}
          onClose={() => setShowBulkModal(false)}
          onSuccess={async (msg) => {
            setNotice(msg);
            await onRefresh();
          }}
        />
      )}

      {showImportModal && (
        <CsvRateImportModal
          target="LOAN"
          onClose={() => setShowImportModal(false)}
          onSuccess={async (msg) => {
            setNotice(msg);
            await onRefresh();
          }}
        />
      )}
    </>
  );
}

export function AdminCardsPanel({
  banks,
  cards,
  onRefresh,
}: Pick<CatalogProps, 'banks' | 'cards' | 'onRefresh'>) {
  const [editing, setEditing] = useState<
    (Partial<AdminCardRecord> & { bankId?: string }) | null
  >(null);
  const [confirmToggle, setConfirmToggle] = useState<{
    item: AdminCardRecord;
    restore: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingCardImg, setUploadingCardImg] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await saveAdminCard(
        {
          bankId: editing.bankId || editing.bank?.id || banks[0]?.id,
          cardName: editing.cardName || '',
          tierLabel: editing.tierLabel || 'SIGNATURE',
          cardTheme: editing.cardTheme || 'navy',
          bestRewardLabel: editing.bestRewardLabel || '',
          rewardRateDisplay: editing.rewardRateDisplay || '',
          maxCashbackRate: Number(editing.maxCashbackRate),
          annualFee: Number(editing.annualFee),
          foodRate: Number(editing.foodRate),
          fuelRate: Number(editing.fuelRate),
          shoppingRate: Number(editing.shoppingRate),
          travelRate: Number(editing.travelRate),
          otherRate: Number(editing.otherRate),
          monthlyRewardCap:
            editing.monthlyRewardCap !== undefined && editing.monthlyRewardCap !== null
              ? Number(editing.monthlyRewardCap)
              : null,
          minCibilScore: Number(editing.minCibilScore),
          officialUrl: editing.officialUrl || null,
          cardImageUrl: editing.cardImageUrl || null,
          conditions: editing.conditions || null,
          isActive: editing.isActive ?? true,
          lastVerified: editing.lastVerified || null,
          sourceUrl: editing.sourceUrl || null,
          expiresAt: editing.expiresAt || null,
        },
        editing.id,
      );
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save credit card.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<AdminCardRecord>[] = [
    {
      key: 'cardName',
      label: 'Card',
      sortValue: (c) => c.cardName,
      cellClassName: 'py-2.5 pr-3',
      render: (c) => (
        <div>
          <p className="font-semibold text-slate-900">{c.cardName}</p>
          <p className="text-[11px] text-slate-500">{c.bank?.name}</p>
        </div>
      ),
    },
    {
      key: 'annualFee',
      label: 'Fee',
      sortValue: (c) => c.annualFee,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (c) => `₹${c.annualFee}`,
    },
    {
      key: 'maxCashbackRate',
      label: 'Food / Fuel / Shop / Travel',
      sortValue: (c) => c.maxCashbackRate,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-600 whitespace-nowrap',
      render: (c) => `${c.foodRate}% / ${c.fuelRate}% / ${c.shoppingRate}% / ${c.travelRate}%`,
    },
    {
      key: 'minCibilScore',
      label: 'CIBIL',
      sortValue: (c) => c.minCibilScore,
      cellClassName: 'px-3 py-2.5 text-slate-600',
      render: (c) => `${c.minCibilScore}+`,
    },
    {
      key: 'status',
      label: 'Status',
      sortValue: (c) => (c.isActive && !isExpired(c.expiresAt) ? 1 : 0),
      render: (c) => {
        const expired = isExpired(c.expiresAt);
        return (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              c.isActive && !expired
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {!c.isActive ? 'Inactive' : expired ? 'Expired' : 'Active'}
          </span>
        );
      },
    },
    {
      key: 'lastUpdated',
      label: 'Updated',
      sortValue: (c) => c.lastUpdated,
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (c) => formatDateCell(c.lastUpdated),
    },
    {
      key: 'lastVerified',
      label: 'Verified',
      sortValue: (c) => c.lastVerified ?? '',
      cellClassName: 'px-3 py-2.5 text-slate-500 whitespace-nowrap',
      render: (c) => formatDateCell(c.lastVerified),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'py-2.5 pl-3 text-right font-semibold',
      cellClassName: 'py-2.5 pl-3 text-right',
      render: (c) => (
        <div className="flex justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setEditing({
                ...c,
                bankId: c.bank.id,
                lastVerified: toDateInputValue(c.lastVerified),
                expiresAt: toDateInputValue(c.expiresAt),
              });
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            Edit
          </button>
          {c.isActive && !isExpired(c.expiresAt) ? (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: c, restore: false })}
              className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
            >
              Deactivate
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmToggle({ item: c, restore: true })}
              className="rounded-lg border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Restore
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Credit Cards (credit_cards)"
        subtitle="Manage cards, rewards, annual fees, caps, conditions, and verification status."
        rows={cards}
        rowKey={(c) => c.id}
        columns={columns}
        minWidthClass="min-w-[920px]"
        searchPlaceholder="Search card name, bank, or reward label..."
        searchText={(c) => `${c.cardName} ${c.bank?.name ?? ''} ${c.bestRewardLabel} ${c.conditions ?? ''}`}
        filters={[
          {
            id: 'status',
            label: 'Status',
            options: [
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive / Expired' },
            ],
            matches: (c, val) =>
              val === 'ACTIVE'
                ? c.isActive && !isExpired(c.expiresAt)
                : !c.isActive || isExpired(c.expiresAt),
          },
        ]}
        defaultSortKey="maxCashbackRate"
        defaultSortDir="DESC"
        onExportCsv={() => downloadAdminCsv('cards')}
        headerActions={
          <Button
            type="button"
            variant="brand"
            disabled={banks.length === 0}
            onClick={() => {
              setError(null);
              setEditing({
                bankId: banks[0]?.id,
                tierLabel: 'SIGNATURE',
                cardTheme: 'navy',
                bestRewardLabel: 'Shopping',
                rewardRateDisplay: 'Up to 5.0%',
                maxCashbackRate: 5,
                annualFee: 1000,
                foodRate: 1.5,
                fuelRate: 0,
                shoppingRate: 5,
                travelRate: 1,
                otherRate: 0.5,
                minCibilScore: 720,
                isActive: true,
              });
            }}
            className="rounded-xl px-3.5 py-2 text-xs"
          >
            + Add Card
          </Button>
        }
        afterHeader={error ? <div className="mt-3"><Alert variant="error">{error}</Alert></div> : undefined}
      />

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{editing.id ? 'Edit Credit Card' : 'Add Credit Card'}</h3>
            <form onSubmit={handleSave} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-700">Bank *</span>
                  <select value={editing.bankId ?? ''} onChange={(e) => setEditing({ ...editing, bankId: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Card Name *</span>
                  <input required value={editing.cardName ?? ''} onChange={(e) => setEditing({ ...editing, cardName: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Annual Fee (₹) *</span>
                  <input type="number" min={0} required value={editing.annualFee ?? 0} onChange={(e) => setEditing({ ...editing, annualFee: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Max Cashback (%) *</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.maxCashbackRate ?? 0} onChange={(e) => setEditing({ ...editing, maxCashbackRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Food (%)</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.foodRate ?? 0} onChange={(e) => setEditing({ ...editing, foodRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Fuel (%)</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.fuelRate ?? 0} onChange={(e) => setEditing({ ...editing, fuelRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Shopping (%)</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.shoppingRate ?? 0} onChange={(e) => setEditing({ ...editing, shoppingRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Travel (%)</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.travelRate ?? 0} onChange={(e) => setEditing({ ...editing, travelRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Other (%)</span>
                  <input type="number" step="0.01" min={0} max={100} required value={editing.otherRate ?? 0} onChange={(e) => setEditing({ ...editing, otherRate: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Min CIBIL *</span>
                  <input type="number" min={300} max={900} required value={editing.minCibilScore ?? 700} onChange={(e) => setEditing({ ...editing, minCibilScore: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Monthly Reward Cap (₹)</span>
                  <input type="number" min={0} value={editing.monthlyRewardCap ?? ''} onChange={(e) => setEditing({ ...editing, monthlyRewardCap: e.target.value ? Number(e.target.value) : null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Best Reward Label *</span>
                  <input required value={editing.bestRewardLabel ?? ''} onChange={(e) => setEditing({ ...editing, bestRewardLabel: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Display Badge *</span>
                  <input required value={editing.rewardRateDisplay ?? ''} onChange={(e) => setEditing({ ...editing, rewardRateDisplay: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Last Verified</span>
                  <input type="date" value={toDateInputValue(editing.lastVerified ?? null)} onChange={(e) => setEditing({ ...editing, lastVerified: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Expires At</span>
                  <input type="date" value={toDateInputValue(editing.expiresAt ?? null)} onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </label>
              </div>
              <label className="block">
                <span className="font-semibold text-slate-700">Conditions / Terms</span>
                <textarea rows={2} value={editing.conditions ?? ''} onChange={(e) => setEditing({ ...editing, conditions: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Source URL</span>
                <input type="url" value={editing.sourceUrl ?? ''} onChange={(e) => setEditing({ ...editing, sourceUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </label>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3">
                <span className="block font-semibold text-slate-700">
                  Card Image (PNG, JPG, WebP · max 2 MB)
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {editing.cardImageUrl && (
                    <img
                      src={resolveMediaUrl(editing.cardImageUrl) || editing.cardImageUrl}
                      alt="Card preview"
                      className="h-12 w-20 rounded-lg border border-slate-200 bg-white object-cover"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingCardImg}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setError(null);
                      setUploadingCardImg(true);
                      try {
                        const res = await uploadAdminImage(file);
                        setEditing((prev) =>
                          prev ? { ...prev, cardImageUrl: res.url } : prev,
                        );
                      } catch (err) {
                        setError(extractApiErrorMessage(err, 'Card image upload failed.'));
                      } finally {
                        setUploadingCardImg(false);
                      }
                    }}
                    className="flex-1 text-xs text-slate-600"
                  />
                </div>
                <input
                  type="text"
                  value={editing.cardImageUrl ?? ''}
                  onChange={(e) => setEditing({ ...editing, cardImageUrl: e.target.value })}
                  placeholder="Optional uploaded /uploads/media/... URL"
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input type="checkbox" checked={editing.isActive ?? true} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
                Active in credit card comparison
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="secondary" onClick={() => setEditing(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
                <Button type="submit" variant="brand" loading={saving} loadingText="Saving..." className="rounded-xl px-4 py-2 text-xs">Save Card</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
      {confirmToggle && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-sm p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Confirm Card Update</h3>
            <p className="mt-2 text-xs text-slate-600">
              {confirmToggle.restore
                ? `Restore ${confirmToggle.item.cardName} on card comparison?`
                : `Deactivate ${confirmToggle.item.cardName}?`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirmToggle(null)} className="rounded-xl px-4 py-2 text-xs">Cancel</Button>
              <Button
                type="button"
                variant="brand"
                onClick={async () => {
                  const current = confirmToggle;
                  setConfirmToggle(null);
                  if (current.restore) await restoreAdminCard(current.item.id);
                  else await deactivateAdminCard(current.item.id);
                  await onRefresh();
                }}
                className="rounded-xl px-4 py-2 text-xs"
              >
                Confirm
              </Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

export function AdminRewardsPanel({ cards }: Pick<CatalogProps, 'cards'>) {
  const columns: DataTableColumn<AdminCardRecord>[] = [
    {
      key: 'cardName',
      label: 'Card & Bank',
      sortValue: (c) => c.cardName,
      render: (c) => (
        <div>
          <p className="font-semibold text-slate-900">{c.cardName}</p>
          <p className="text-[11px] text-slate-500">{c.bank?.name}</p>
        </div>
      ),
    },
    {
      key: 'foodRate',
      label: 'Food',
      sortValue: (c) => c.foodRate,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (c) => `${c.foodRate}%`,
    },
    {
      key: 'fuelRate',
      label: 'Fuel',
      sortValue: (c) => c.fuelRate,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (c) => `${c.fuelRate}%`,
    },
    {
      key: 'shoppingRate',
      label: 'Shopping',
      sortValue: (c) => c.shoppingRate,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (c) => `${c.shoppingRate}%`,
    },
    {
      key: 'travelRate',
      label: 'Travel',
      sortValue: (c) => c.travelRate,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (c) => `${c.travelRate}%`,
    },
    {
      key: 'otherRate',
      label: 'Other',
      sortValue: (c) => c.otherRate,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (c) => `${c.otherRate}%`,
    },
    {
      key: 'monthlyRewardCap',
      label: 'Monthly Cap',
      sortValue: (c) => c.monthlyRewardCap ?? -1,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-600',
      render: (c) => (c.monthlyRewardCap !== null ? `₹${c.monthlyRewardCap}` : 'No cap'),
    },
    {
      key: 'annualFee',
      label: 'Annual Fee',
      sortValue: (c) => c.annualFee,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (c) => `₹${c.annualFee}`,
    },
    {
      key: 'conditions',
      label: 'Conditions',
      cellClassName: 'max-w-[220px] truncate py-2.5 pl-3 text-slate-500',
      render: (c) => <span title={c.conditions ?? ''}>{c.conditions || '—'}</span>,
    },
  ];

  return (
    <AdminDataTable
      title="Credit Card Rewards & Caps (credit_cards)"
      subtitle="Focused view of category reward rates, monthly caps, annual fees, and reward conditions."
      rows={cards}
      rowKey={(c) => c.id}
      columns={columns}
      minWidthClass="min-w-[940px]"
      searchPlaceholder="Search card, bank, category highlight, or conditions..."
      searchText={(c) => `${c.cardName} ${c.bank?.name ?? ''} ${c.bestRewardLabel} ${c.conditions ?? ''}`}
      filters={[
        {
          id: 'status',
          label: 'Status',
          options: [
            { value: 'ACTIVE', label: 'Active' },
            { value: 'INACTIVE', label: 'Inactive' },
          ],
          matches: (c, val) => (val === 'ACTIVE' ? c.isActive : !c.isActive),
        },
      ]}
      defaultSortKey="shoppingRate"
      defaultSortDir="DESC"
      onExportCsv={() => downloadAdminCsv('rewards')}
      exportLabel="Export Rewards CSV"
    />
  );
}
