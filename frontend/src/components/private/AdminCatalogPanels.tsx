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
  saveAdminBank,
  saveAdminCard,
  saveAdminFdProduct,
  saveAdminLoanProduct,
} from '../../api/admin';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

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
  const [saving, setSaving] = useState(false);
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

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Banks &amp; NBFCs ({banks.length})</h2>
          <p className="text-xs text-slate-500">Manage partner banks, official links, and verification dates.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => downloadAdminCsv('banks')} className="rounded-xl px-3.5 py-2 text-xs">
            Export CSV
          </Button>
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
        </div>
      </div>

      {error && <div className="mt-4"><Alert variant="error">{error}</Alert></div>}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">Bank</th>
              <th className="px-3 py-2.5 font-semibold">Type</th>
              <th className="px-3 py-2.5 font-semibold">Rating</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 font-semibold">Last Updated</th>
              <th className="px-3 py-2.5 font-semibold">Last Verified</th>
              <th className="py-2.5 pl-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {banks.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/70">
                <td className="py-2.5 pr-3">
                  <p className="font-semibold text-slate-900">{b.name}</p>
                  {b.sourceUrl && <p className="max-w-[200px] truncate text-[11px] text-slate-400">{b.sourceUrl}</p>}
                </td>
                <td className="px-3 py-2.5 text-slate-700">{b.institutionType}</td>
                <td className="px-3 py-2.5 text-slate-600">{b.ratingLabel || '—'}</td>
                <td className="px-3 py-2.5">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    {b.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-slate-500">{formatDateCell(b.lastUpdated)}</td>
                <td className="px-3 py-2.5 text-slate-500">{formatDateCell(b.lastVerified)}</td>
                <td className="py-2.5 pl-3 text-right">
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
                    {b.isActive && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deactivateAdminBank(b.id);
                          await onRefresh();
                        }}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
    </Card>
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
  const [saving, setSaving] = useState(false);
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

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">FD Rates &amp; Tenures ({fdProducts.length})</h2>
          <p className="text-xs text-slate-500">Edits reflect immediately on the public FD comparison page.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => downloadAdminCsv('fd-products')} className="rounded-xl px-3.5 py-2 text-xs">
            Export CSV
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
      </div>

      {error && <div className="mt-4"><Alert variant="error">{error}</Alert></div>}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">Bank</th>
              <th className="px-3 py-2.5 font-semibold">Category</th>
              <th className="px-3 py-2.5 font-semibold">Tenure</th>
              <th className="px-3 py-2.5 font-semibold">Rate</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 font-semibold">Updated</th>
              <th className="px-3 py-2.5 font-semibold">Verified</th>
              <th className="py-2.5 pl-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {fdProducts.map((f) => {
              const expired = Boolean(f.expiresAt && new Date(f.expiresAt) <= new Date());
              return (
                <tr key={f.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{f.bank?.name}</td>
                  <td className="px-3 py-2.5 text-slate-700">{f.category}</td>
                  <td className="px-3 py-2.5 text-slate-600">{f.minTenureMonths}–{f.maxTenureMonths}m</td>
                  <td className="px-3 py-2.5 font-bold tabular-nums text-emerald-700">{f.interestRate.toFixed(2)}%</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${f.isActive && !expired ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {!f.isActive ? 'Inactive' : expired ? 'Expired' : 'Active'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-500">{formatDateCell(f.lastUpdated)}</td>
                  <td className="px-3 py-2.5 text-slate-500">{formatDateCell(f.lastVerified)}</td>
                  <td className="py-2.5 pl-3 text-right">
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
                      {f.isActive && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deactivateAdminFdProduct(f.id);
                            await onRefresh();
                          }}
                          className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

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
    </Card>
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
  const [saving, setSaving] = useState(false);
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

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Loans &amp; Fees ({loanProducts.length})</h2>
          <p className="text-xs text-slate-500">Manage loan categories, rates, processing fees, and CIBIL criteria.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => downloadAdminCsv('loan-products')} className="rounded-xl px-3.5 py-2 text-xs">
            Export CSV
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
      </div>

      {error && <div className="mt-4"><Alert variant="error">{error}</Alert></div>}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">Bank</th>
              <th className="px-3 py-2.5 font-semibold">Category</th>
              <th className="px-3 py-2.5 font-semibold">Rate</th>
              <th className="px-3 py-2.5 font-semibold">Fees</th>
              <th className="px-3 py-2.5 font-semibold">CIBIL</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 font-semibold">Updated</th>
              <th className="px-3 py-2.5 font-semibold">Verified</th>
              <th className="py-2.5 pl-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loanProducts.map((l) => {
              const expired = Boolean(l.expiresAt && new Date(l.expiresAt) <= new Date());
              return (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{l.bank?.name}</td>
                  <td className="px-3 py-2.5 text-slate-700">{l.loanType}</td>
                  <td className="px-3 py-2.5 font-bold tabular-nums text-emerald-700">{l.interestRate.toFixed(2)}%</td>
                  <td className="px-3 py-2.5 text-slate-600">{l.processingFeePercent}% + ₹{l.processingFeeFixed}</td>
                  <td className="px-3 py-2.5 text-slate-600">{l.minCibilScore}+</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${l.isActive && !expired ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {!l.isActive ? 'Inactive' : expired ? 'Expired' : 'Active'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-500">{formatDateCell(l.lastUpdated)}</td>
                  <td className="px-3 py-2.5 text-slate-500">{formatDateCell(l.lastVerified)}</td>
                  <td className="py-2.5 pl-3 text-right">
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
                      {l.isActive && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deactivateAdminLoanProduct(l.id);
                            await onRefresh();
                          }}
                          className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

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
    </Card>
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
  const [saving, setSaving] = useState(false);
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

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Credit Cards ({cards.length})</h2>
          <p className="text-xs text-slate-500">Manage rewards, annual fees, caps, conditions, and verification status.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => downloadAdminCsv('cards')} className="rounded-xl px-3.5 py-2 text-xs">
            Export CSV
          </Button>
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
        </div>
      </div>

      {error && <div className="mt-4"><Alert variant="error">{error}</Alert></div>}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3 font-semibold">Card</th>
              <th className="px-3 py-2.5 font-semibold">Fee</th>
              <th className="px-3 py-2.5 font-semibold">Food / Fuel / Shop / Travel</th>
              <th className="px-3 py-2.5 font-semibold">CIBIL</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 font-semibold">Updated</th>
              <th className="px-3 py-2.5 font-semibold">Verified</th>
              <th className="py-2.5 pl-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cards.map((c) => {
              const expired = Boolean(c.expiresAt && new Date(c.expiresAt) <= new Date());
              return (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-slate-900">{c.cardName}</p>
                    <p className="text-[11px] text-slate-500">{c.bank?.name}</p>
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-slate-700">₹{c.annualFee}</td>
                  <td className="px-3 py-2.5 tabular-nums text-slate-600">
                    {c.foodRate}% / {c.fuelRate}% / {c.shoppingRate}% / {c.travelRate}%
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{c.minCibilScore}+</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.isActive && !expired ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {!c.isActive ? 'Inactive' : expired ? 'Expired' : 'Active'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-500">{formatDateCell(c.lastUpdated)}</td>
                  <td className="px-3 py-2.5 text-slate-500">{formatDateCell(c.lastVerified)}</td>
                  <td className="py-2.5 pl-3 text-right">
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
                      {c.isActive && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deactivateAdminCard(c.id);
                            await onRefresh();
                          }}
                          className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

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
    </Card>
  );
}
