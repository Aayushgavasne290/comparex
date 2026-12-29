import { Bank } from '../banks/bank.entity';
import { CustomerCategory, FdProduct } from '../fd/fd-product.entity';
import { LoanProduct, LoanType } from '../loans/loan-product.entity';

const HTTP_URL_REGEX = /^https?:\/\/[^\s<>"]+$/i;

export type ImportTarget = 'FD' | 'LOAN';

export interface ParsedCsvPreviewRow {
  rowNumber: number;
  valid: boolean;
  operation: 'CREATE' | 'UPDATE' | 'ERROR';
  summary: string;
  error: string | null;
  matchedId?: string;
  fdPayload?: {
    bank: Bank;
    category: CustomerCategory;
    minTenureMonths: number;
    maxTenureMonths: number;
    slabLabel: string | null;
    interestRate: number;
    compoundingPerYear: number;
    isActive: boolean;
    lastVerified: Date | null;
    sourceUrl: string | null;
    expiresAt: Date | null;
  };
  loanPayload?: {
    bank: Bank;
    loanType: LoanType;
    minAmount: number;
    maxAmount: number;
    minTenureMonths: number;
    maxTenureMonths: number;
    interestRate: number;
    processingFeePercent: number;
    processingFeeFixed: number;
    minCibilScore: number;
    isActive: boolean;
    lastVerified: Date | null;
    sourceUrl: string | null;
    expiresAt: Date | null;
  };
}

export interface CsvImportPreviewResult {
  target: ImportTarget;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  rows: ParsedCsvPreviewRow[];
}

export function parseCsvRows(rawCsv: string): string[][] {
  const text = rawCsv.replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[%()]/g, '')
    .replace(/[\s-]+/g, '_');
}

function cleanText(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[<>]/g, '').trim();
  return cleaned.length > 0 ? cleaned : null;
}

function parseBoolCell(raw: string | undefined, defaultValue: boolean): boolean {
  if (!raw) return defaultValue;
  const val = raw.trim().toLowerCase();
  if (['true', '1', 'yes', 'active'].includes(val)) return true;
  if (['false', '0', 'no', 'inactive'].includes(val)) return false;
  return defaultValue;
}

function parseDateCell(
  raw: string | undefined,
  fieldName: string,
): { date: Date | null; error?: string } {
  const val = raw?.trim();
  if (!val) return { date: null };
  const parsed = new Date(val);
  if (Number.isNaN(parsed.getTime())) {
    return { date: null, error: `Invalid ${fieldName} date "${val}"` };
  }
  return { date: parsed };
}

function parseUrlCell(
  raw: string | undefined,
  fieldName: string,
): { url: string | null; error?: string } {
  const val = cleanText(raw);
  if (!val) return { url: null };
  if (!HTTP_URL_REGEX.test(val)) {
    return { url: null, error: `${fieldName} must start with http:// or https://` };
  }
  return { url: val };
}

function findBankByCell(banks: Bank[], rawBankName: string | undefined): Bank | null {
  const needle = rawBankName?.trim().toLowerCase();
  if (!needle) return null;
  return (
    banks.find(
      (b) =>
        b.name.trim().toLowerCase() === needle ||
        (b.shortName ?? '').trim().toLowerCase() === needle,
    ) ?? null
  );
}

function cellValue(record: Record<string, string>, aliases: string[]): string | undefined {
  for (const key of aliases) {
    if (record[key] !== undefined && record[key] !== '') {
      return record[key];
    }
  }
  return undefined;
}

export function buildRateCsvPreview(params: {
  target: ImportTarget;
  csvText: string;
  banks: Bank[];
  existingFds: FdProduct[];
  existingLoans: LoanProduct[];
}): CsvImportPreviewResult {
  const matrix = parseCsvRows(params.csvText);
  if (matrix.length < 2) {
    return {
      target: params.target,
      totalRows: 0,
      validCount: 0,
      invalidCount: 1,
      rows: [
        {
          rowNumber: 1,
          valid: false,
          operation: 'ERROR',
          summary: 'Empty or header-only CSV',
          error: 'CSV must contain a header row and at least one data row.',
        },
      ],
    };
  }

  const headers = matrix[0].map(normalizeHeader);
  const dataRows = matrix.slice(1, 501);
  const previewRows: ParsedCsvPreviewRow[] = [];

  for (let idx = 0; idx < dataRows.length; idx += 1) {
    const rowNumber = idx + 2;
    const rawRow = dataRows[idx];
    const record: Record<string, string> = {};
    headers.forEach((h, cIdx) => {
      record[h] = rawRow[cIdx] ?? '';
    });

    const bankName = cellValue(record, ['bank', 'bank_name', 'institution']);
    const bank = findBankByCell(params.banks, bankName);
    if (!bank) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: bankName ? `${bankName}` : `Row ${rowNumber}`,
        error: `Unknown bank "${bankName || '(blank)'}". Add the bank first.`,
      });
      continue;
    }

    const lastVerifiedRes = parseDateCell(
      cellValue(record, ['last_verified', 'verified_at']),
      'last_verified',
    );
    const expiresAtRes = parseDateCell(
      cellValue(record, ['expires_at', 'expiry']),
      'expires_at',
    );
    const sourceUrlRes = parseUrlCell(
      cellValue(record, ['source_url', 'source']),
      'source_url',
    );
    const metaErr =
      lastVerifiedRes.error || expiresAtRes.error || sourceUrlRes.error;
    if (metaErr) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: bank.name,
        error: metaErr,
      });
      continue;
    }

    if (params.target === 'FD') {
      const catRaw = (
        cellValue(record, ['category', 'customer_category']) || 'REGULAR'
      )
        .trim()
        .toUpperCase();
      if (catRaw !== 'REGULAR' && catRaw !== 'SENIOR') {
        previewRows.push({
          rowNumber,
          valid: false,
          operation: 'ERROR',
          summary: `${bank.name} · ${catRaw}`,
          error: 'category must be REGULAR or SENIOR.',
        });
        continue;
      }

      const minMonths = Number(cellValue(record, ['min_months', 'min_tenure_months']));
      const maxMonths = Number(cellValue(record, ['max_months', 'max_tenure_months']));
      const rate = Number(cellValue(record, ['interest_rate', 'rate']));
      const compoundingRaw = cellValue(record, ['compounding_per_year', 'compounding_yr']);
      const compounding = compoundingRaw ? Number(compoundingRaw) : 4;

      if (
        !Number.isInteger(minMonths) ||
        !Number.isInteger(maxMonths) ||
        minMonths < 1 ||
        maxMonths > 120 ||
        minMonths > maxMonths
      ) {
        previewRows.push({
          rowNumber,
          valid: false,
          operation: 'ERROR',
          summary: `${bank.name} (${catRaw})`,
          error: 'Tenure months must be integers between 1 and 120 with min <= max.',
        });
        continue;
      }

      if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        previewRows.push({
          rowNumber,
          valid: false,
          operation: 'ERROR',
          summary: `${bank.name} (${catRaw} ${minMonths}-${maxMonths}m)`,
          error: 'interest_rate must be between 0 and 100.',
        });
        continue;
      }

      if (!Number.isInteger(compounding) || compounding < 1 || compounding > 12) {
        previewRows.push({
          rowNumber,
          valid: false,
          operation: 'ERROR',
          summary: `${bank.name} (${catRaw})`,
          error: 'compounding_per_year must be an integer between 1 and 12.',
        });
        continue;
      }

      const existing = params.existingFds.find(
        (f) =>
          f.bank?.id === bank.id &&
          f.category === catRaw &&
          f.minTenureMonths === minMonths &&
          f.maxTenureMonths === maxMonths,
      );

      previewRows.push({
        rowNumber,
        valid: true,
        operation: existing ? 'UPDATE' : 'CREATE',
        matchedId: existing?.id,
        summary: `${bank.name} · ${catRaw} ${minMonths}–${maxMonths}m @ ${rate.toFixed(2)}%`,
        error: null,
        fdPayload: {
          bank,
          category: catRaw as CustomerCategory,
          minTenureMonths: minMonths,
          maxTenureMonths: maxMonths,
          slabLabel:
            cleanText(cellValue(record, ['slab_label', 'label'])) ??
            `${minMonths}–${maxMonths} months`,
          interestRate: Number(rate.toFixed(2)),
          compoundingPerYear: compounding,
          isActive: parseBoolCell(cellValue(record, ['is_active', 'active']), true),
          lastVerified: lastVerifiedRes.date,
          sourceUrl: sourceUrlRes.url,
          expiresAt: expiresAtRes.date,
        },
      });
      continue;
    }

    // LOAN target
    const loanTypeRaw = (cellValue(record, ['loan_type', 'category']) || '')
      .trim()
      .toUpperCase();
    if (!['HOME', 'CAR', 'PERSONAL', 'EDUCATION'].includes(loanTypeRaw)) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: `${bank.name} · ${loanTypeRaw || 'LOAN'}`,
        error: 'loan_type must be HOME, CAR, PERSONAL, or EDUCATION.',
      });
      continue;
    }

    const minAmount = Number(cellValue(record, ['min_amount']) ?? 50000);
    const maxAmount = Number(cellValue(record, ['max_amount']) ?? 50000000);
    const minMonths = Number(cellValue(record, ['min_months', 'min_tenure_months']) ?? 12);
    const maxMonths = Number(cellValue(record, ['max_months', 'max_tenure_months']) ?? 240);
    const rate = Number(cellValue(record, ['interest_rate', 'rate']));
    const feePct = Number(cellValue(record, ['processing_fee_percent', 'fee_percent']) ?? 0);
    const feeFixed = Number(cellValue(record, ['processing_fee_fixed', 'fee_fixed']) ?? 0);
    const minCibil = Number(cellValue(record, ['min_cibil', 'min_cibil_score']) ?? 700);

    if (
      !Number.isFinite(minAmount) ||
      !Number.isFinite(maxAmount) ||
      minAmount < 0 ||
      maxAmount < minAmount
    ) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: `${bank.name} · ${loanTypeRaw}`,
        error: 'Amounts must be non-negative with min_amount <= max_amount.',
      });
      continue;
    }

    if (
      !Number.isInteger(minMonths) ||
      !Number.isInteger(maxMonths) ||
      minMonths < 1 ||
      maxMonths > 480 ||
      minMonths > maxMonths
    ) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: `${bank.name} · ${loanTypeRaw}`,
        error: 'Tenure months must be integers between 1 and 480 with min <= max.',
      });
      continue;
    }

    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: `${bank.name} · ${loanTypeRaw}`,
        error: 'interest_rate must be between 0 and 100.',
      });
      continue;
    }

    if (
      !Number.isFinite(feePct) ||
      feePct < 0 ||
      feePct > 100 ||
      !Number.isFinite(feeFixed) ||
      feeFixed < 0
    ) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: `${bank.name} · ${loanTypeRaw}`,
        error: 'Processing fees cannot be negative (and % fee must be 0–100).',
      });
      continue;
    }

    if (!Number.isInteger(minCibil) || minCibil < 300 || minCibil > 900) {
      previewRows.push({
        rowNumber,
        valid: false,
        operation: 'ERROR',
        summary: `${bank.name} · ${loanTypeRaw}`,
        error: 'min_cibil must be an integer between 300 and 900.',
      });
      continue;
    }

    const existing = params.existingLoans.find(
      (l) => l.bank?.id === bank.id && l.loanType === loanTypeRaw,
    );

    previewRows.push({
      rowNumber,
      valid: true,
      operation: existing ? 'UPDATE' : 'CREATE',
      matchedId: existing?.id,
      summary: `${bank.name} · ${loanTypeRaw} @ ${rate.toFixed(2)}% (${feePct}% + ₹${feeFixed})`,
      error: null,
      loanPayload: {
        bank,
        loanType: loanTypeRaw as LoanType,
        minAmount,
        maxAmount,
        minTenureMonths: minMonths,
        maxTenureMonths: maxMonths,
        interestRate: Number(rate.toFixed(2)),
        processingFeePercent: Number(feePct.toFixed(2)),
        processingFeeFixed: Math.round(feeFixed),
        minCibilScore: minCibil,
        isActive: parseBoolCell(cellValue(record, ['is_active', 'active']), true),
        lastVerified: lastVerifiedRes.date,
        sourceUrl: sourceUrlRes.url,
        expiresAt: expiresAtRes.date,
      },
    });
  }

  const validCount = previewRows.filter((r) => r.valid).length;
  const invalidCount = previewRows.filter((r) => !r.valid).length;

  return {
    target: params.target,
    totalRows: previewRows.length,
    validCount,
    invalidCount,
    rows: previewRows,
  };
}
