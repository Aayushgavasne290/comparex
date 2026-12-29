import { FormEvent, useState } from 'react';
import {
  AdminBankRecord,
  bulkUpdateAdminRates,
  commitAdminCsvImport,
  CsvImportPreviewResult,
  previewAdminCsvImport,
} from '../../api/admin';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

const FD_CSV_SAMPLE = [
  'bank,category,min_tenure_months,max_tenure_months,slab_label,interest_rate,compounding_per_year,source_url',
  'HDFC Bank,REGULAR,12,23,12–23 months,7.15,4,https://www.hdfcbank.com',
  'HDFC Bank,SENIOR,12,23,12–23 months,7.65,4,https://www.hdfcbank.com',
].join('\n');

const LOAN_CSV_SAMPLE = [
  'bank,loan_type,min_amount,max_amount,min_tenure_months,max_tenure_months,interest_rate,processing_fee_percent,processing_fee_fixed,min_cibil,source_url',
  'HDFC Bank,HOME,100000,50000000,12,360,8.45,0,15000,720,https://www.hdfcbank.com',
].join('\n');

export function BulkRateUpdateModal({
  productType,
  banks,
  onClose,
  onSuccess,
}: {
  productType: 'FD' | 'LOAN';
  banks: AdminBankRecord[];
  onClose: () => void;
  onSuccess: (summary: string) => Promise<void>;
}) {
  const [bankId, setBankId] = useState(banks[0]?.id ?? '');
  const [categoryOrLoanType, setCategoryOrLoanType] = useState('ALL');
  const [mode, setMode] = useState<'DELTA' | 'SET'>('DELTA');
  const [value, setValue] = useState('0.25');
  const [lastVerified, setLastVerified] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number(value);
    if (!Number.isFinite(num)) {
      setError('Enter a valid numeric rate adjustment or target rate.');
      return;
    }

    setSaving(true);
    try {
      const res = await bulkUpdateAdminRates({
        bankId,
        productType,
        categoryOrLoanType,
        mode,
        value: num,
        lastVerified: lastVerified || undefined,
        sourceUrl: sourceUrl.trim() || undefined,
      });
      await onSuccess(
        `Bulk updated ${res.updatedCount} ${productType} rate(s) for ${res.bankName}.`,
      );
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Bulk update failed.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <Card className="w-full max-w-md p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-900">
          Bulk Update {productType === 'FD' ? 'FD' : 'Loan'} Rates
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Update all matching {productType} rates for one bank in a single audited action.
        </p>

        {error && (
          <div className="mt-3">
            <Alert variant="error">{error}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <label className="block">
            <span className="font-semibold text-slate-700">Bank *</span>
            <select
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="font-semibold text-slate-700">
              {productType === 'FD' ? 'Customer Category' : 'Loan Category'}
            </span>
            <select
              value={categoryOrLoanType}
              onChange={(e) => setCategoryOrLoanType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="ALL">All Categories</option>
              {productType === 'FD' ? (
                <>
                  <option value="REGULAR">REGULAR only</option>
                  <option value="SENIOR">SENIOR only</option>
                </>
              ) : (
                <>
                  <option value="HOME">HOME</option>
                  <option value="CAR">CAR</option>
                  <option value="PERSONAL">PERSONAL</option>
                  <option value="EDUCATION">EDUCATION</option>
                </>
              )}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-semibold text-slate-700">Update Mode *</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'DELTA' | 'SET')}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="DELTA">Shift by +/- %</option>
                <option value="SET">Set Exact Rate (%)</option>
              </select>
            </label>

            <label className="block">
              <span className="font-semibold text-slate-700">
                {mode === 'DELTA' ? 'Rate Change (%)' : 'New Rate (%)'} *
              </span>
              <input
                type="number"
                step="0.01"
                min={mode === 'DELTA' ? -100 : 0}
                max={100}
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-semibold text-slate-700">Last Verified (optional)</span>
              <input
                type="date"
                value={lastVerified}
                onChange={(e) => setLastVerified(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Source URL (optional)</span>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="brand"
              loading={saving}
              loadingText="Updating..."
              className="rounded-xl px-4 py-2 text-xs"
            >
              Apply Bulk Update
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function CsvRateImportModal({
  target,
  onClose,
  onSuccess,
}: {
  target: 'FD' | 'LOAN';
  onClose: () => void;
  onSuccess: (summary: string) => Promise<void>;
}) {
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<CsvImportPreviewResult | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFilePick = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setPreview(null);
    setError(null);
  };

  const handlePreview = async () => {
    setError(null);
    setPreview(null);
    if (!csvText.trim()) {
      setError('Upload a CSV file or paste CSV rows first.');
      return;
    }
    setPreviewing(true);
    try {
      const res = await previewAdminCsvImport({ target, csvText });
      setPreview(res);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to parse CSV preview.'));
    } finally {
      setPreviewing(false);
    }
  };

  const handleCommit = async () => {
    if (!preview || preview.validCount === 0 || preview.invalidCount > 0) return;
    setError(null);
    setCommitting(true);
    try {
      const res = await commitAdminCsvImport({ target, csvText });
      await onSuccess(
        `CSV import complete: ${res.createdCount} created, ${res.updatedCount} updated.`,
      );
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'CSV import failed.'));
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Import {target === 'FD' ? 'FD Slabs' : 'Loan Rates'} from CSV
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Validate and preview every row before saving changes to PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCsvText(target === 'FD' ? FD_CSV_SAMPLE : LOAN_CSV_SAMPLE);
              setPreview(null);
              setError(null);
            }}
            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#0b4ef6] hover:bg-blue-100"
          >
            Load Sample CSV
          </button>
        </div>

        {error && (
          <div className="mt-3">
            <Alert variant="error">{error}</Alert>
          </div>
        )}

        <div className="mt-4 space-y-3 text-xs">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
          />

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setPreview(null);
            }}
            placeholder="Paste CSV with header row here..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px] text-slate-800"
          />

          {preview && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="text-slate-700">
                  Preview ({preview.totalRows} rows):
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                  {preview.validCount} valid
                </span>
                {preview.invalidCount > 0 && (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-800">
                    {preview.invalidCount} error(s)
                  </span>
                )}
              </div>

              <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="px-2.5 py-1.5 font-semibold">Row</th>
                      <th className="px-2.5 py-1.5 font-semibold">Action</th>
                      <th className="px-2.5 py-1.5 font-semibold">Summary</th>
                      <th className="px-2.5 py-1.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.rows.map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="px-2.5 py-1.5 tabular-nums text-slate-500">
                          {r.rowNumber}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono font-semibold">
                          {r.operation}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-800">
                          {r.summary}
                        </td>
                        <td className="px-2.5 py-1.5">
                          {r.valid ? (
                            <span className="text-emerald-700">Valid</span>
                          ) : (
                            <span className="text-rose-700">{r.error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              loading={previewing}
              loadingText="Checking..."
              onClick={handlePreview}
              className="rounded-xl px-4 py-2 text-xs"
            >
              Preview Import
            </Button>
            <Button
              type="button"
              variant="brand"
              disabled={!preview || preview.validCount === 0 || preview.invalidCount > 0}
              loading={committing}
              loadingText="Importing..."
              onClick={handleCommit}
              className="rounded-xl px-4 py-2 text-xs"
            >
              Confirm &amp; Save ({preview?.validCount ?? 0})
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
