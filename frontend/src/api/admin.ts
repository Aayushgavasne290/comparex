import { User, UserRole } from '../types/auth';
import api from './axios';

export type BankInstitutionType = 'PUBLIC_BANK' | 'PRIVATE_BANK' | 'NBFC';
export type FdCategoryType = 'REGULAR' | 'SENIOR';
export type LoanTypeValue = 'HOME' | 'CAR' | 'PERSONAL' | 'EDUCATION';

export interface AdminLoginChallenge {
  message: string;
  challengeToken: string;
  maskedEmail: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
}

export interface AdminOverviewStats {
  totalUsers: number;
  newSignupsThisWeek: number;
  totalBanks: number;
  activeBanks: number;
  totalFdRecords: number;
  activeFdRecords: number;
  totalLoanRecords: number;
  activeLoanRecords: number;
  totalCardRecords: number;
  activeCardRecords: number;
  lastDataUpdateDate: string | null;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: UserRole;
  isBlocked: boolean;
  blockedAt: string | null;
  createdAt: string;
}

export interface PaginatedUsersResponse {
  items: AdminUserRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminBankRecord {
  id: string;
  name: string;
  shortName: string | null;
  institutionType: BankInstitutionType;
  ratingLabel: string | null;
  logoPath: string | null;
  officialUrl: string | null;
  sourceUrl: string | null;
  isActive: boolean;
  lastUpdated: string;
  lastVerified: string | null;
}

export interface AdminFdRecord {
  id: string;
  bank: AdminBankRecord;
  category: FdCategoryType;
  minTenureMonths: number;
  maxTenureMonths: number;
  slabLabel: string | null;
  interestRate: number;
  compoundingPerYear: number;
  isActive: boolean;
  lastUpdated: string;
  lastVerified: string | null;
  sourceUrl: string | null;
  expiresAt: string | null;
}

export interface AdminLoanRecord {
  id: string;
  bank: AdminBankRecord;
  loanType: LoanTypeValue;
  minAmount: number;
  maxAmount: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  interestRate: number;
  processingFeePercent: number;
  processingFeeFixed: number;
  minCibilScore: number;
  isActive: boolean;
  lastUpdated: string;
  lastVerified: string | null;
  sourceUrl: string | null;
  expiresAt: string | null;
}

export interface AdminCardRecord {
  id: string;
  bank: AdminBankRecord;
  cardName: string;
  tierLabel: string;
  cardTheme: string;
  bestRewardLabel: string;
  rewardRateDisplay: string;
  maxCashbackRate: number;
  annualFee: number;
  foodRate: number;
  fuelRate: number;
  shoppingRate: number;
  travelRate: number;
  otherRate: number;
  monthlyRewardCap: number | null;
  foodRewardCap: number | null;
  fuelRewardCap: number | null;
  shoppingRewardCap: number | null;
  travelRewardCap: number | null;
  otherRewardCap: number | null;
  minCibilScore: number;
  officialUrl: string | null;
  conditions: string | null;
  sourceUrl: string | null;
  isActive: boolean;
  lastUpdated: string;
  lastVerified: string | null;
  expiresAt: string | null;
}

export interface AuditLogRecord {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  changes: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export type ExportableTable =
  | 'users'
  | 'banks'
  | 'fd-products'
  | 'loan-products'
  | 'cards'
  | 'audit-logs';

export async function adminLogin(
  email: string,
  password: string,
): Promise<AdminLoginChallenge> {
  const response = await api.post<AdminLoginChallenge>('/api/admin/auth/login', {
    email,
    password,
  });
  return response.data;
}

export async function adminResendOtp(
  challengeToken: string,
): Promise<AdminLoginChallenge> {
  const response = await api.post<AdminLoginChallenge>(
    '/api/admin/auth/resend-otp',
    { challengeToken },
  );
  return response.data;
}

export async function adminVerifyOtp(
  challengeToken: string,
  otp: string,
): Promise<User> {
  const response = await api.post<{ admin: User }>(
    '/api/admin/auth/verify-otp',
    { challengeToken, otp },
  );
  return response.data.admin;
}

export async function fetchAdminMe(): Promise<User> {
  const response = await api.get<{ admin: User }>('/api/admin/auth/me');
  return response.data.admin;
}

export async function adminLogout(): Promise<void> {
  await api.post('/api/admin/auth/logout');
}

export async function fetchAdminOverview(): Promise<AdminOverviewStats> {
  const res = await api.get<AdminOverviewStats>('/api/admin/overview');
  return res.data;
}

export async function fetchAdminUsers(params: {
  search?: string;
  role?: string;
  verified?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedUsersResponse> {
  const res = await api.get<PaginatedUsersResponse>('/api/admin/users', {
    params,
  });
  return res.data;
}

export async function setAdminUserBlocked(
  id: string,
  blocked: boolean,
): Promise<AdminUserRecord> {
  const res = await api.patch<AdminUserRecord>(`/api/admin/users/${id}/block`, {
    blocked,
  });
  return res.data;
}

export async function setAdminUserRole(
  id: string,
  role: UserRole,
): Promise<AdminUserRecord> {
  const res = await api.patch<AdminUserRecord>(`/api/admin/users/${id}/role`, {
    role,
  });
  return res.data;
}

export async function deleteAdminUser(id: string): Promise<void> {
  await api.delete(`/api/admin/users/${id}`);
}

export async function fetchAdminBanks(): Promise<AdminBankRecord[]> {
  const res = await api.get<AdminBankRecord[]>('/api/admin/banks');
  return res.data;
}

export async function saveAdminBank(
  payload: Record<string, unknown>,
  id?: string,
): Promise<AdminBankRecord> {
  if (id) {
    const res = await api.patch<AdminBankRecord>(`/api/admin/banks/${id}`, payload);
    return res.data;
  }
  const res = await api.post<AdminBankRecord>('/api/admin/banks', payload);
  return res.data;
}

export async function deactivateAdminBank(id: string): Promise<AdminBankRecord> {
  const res = await api.delete<AdminBankRecord>(`/api/admin/banks/${id}`);
  return res.data;
}

export async function fetchAdminFdProducts(): Promise<AdminFdRecord[]> {
  const res = await api.get<AdminFdRecord[]>('/api/admin/fd-products');
  return res.data;
}

export async function saveAdminFdProduct(
  payload: Record<string, unknown>,
  id?: string,
): Promise<AdminFdRecord> {
  if (id) {
    const res = await api.patch<AdminFdRecord>(`/api/admin/fd-products/${id}`, payload);
    return res.data;
  }
  const res = await api.post<AdminFdRecord>('/api/admin/fd-products', payload);
  return res.data;
}

export async function deactivateAdminFdProduct(id: string): Promise<AdminFdRecord> {
  const res = await api.delete<AdminFdRecord>(`/api/admin/fd-products/${id}`);
  return res.data;
}

export async function fetchAdminLoanProducts(): Promise<AdminLoanRecord[]> {
  const res = await api.get<AdminLoanRecord[]>('/api/admin/loan-products');
  return res.data;
}

export async function saveAdminLoanProduct(
  payload: Record<string, unknown>,
  id?: string,
): Promise<AdminLoanRecord> {
  if (id) {
    const res = await api.patch<AdminLoanRecord>(`/api/admin/loan-products/${id}`, payload);
    return res.data;
  }
  const res = await api.post<AdminLoanRecord>('/api/admin/loan-products', payload);
  return res.data;
}

export async function deactivateAdminLoanProduct(
  id: string,
): Promise<AdminLoanRecord> {
  const res = await api.delete<AdminLoanRecord>(`/api/admin/loan-products/${id}`);
  return res.data;
}

export async function fetchAdminCards(): Promise<AdminCardRecord[]> {
  const res = await api.get<AdminCardRecord[]>('/api/admin/cards');
  return res.data;
}

export async function saveAdminCard(
  payload: Record<string, unknown>,
  id?: string,
): Promise<AdminCardRecord> {
  if (id) {
    const res = await api.patch<AdminCardRecord>(`/api/admin/cards/${id}`, payload);
    return res.data;
  }
  const res = await api.post<AdminCardRecord>('/api/admin/cards', payload);
  return res.data;
}

export async function deactivateAdminCard(id: string): Promise<AdminCardRecord> {
  const res = await api.delete<AdminCardRecord>(`/api/admin/cards/${id}`);
  return res.data;
}

export async function fetchAdminAuditLogs(limit = 100): Promise<AuditLogRecord[]> {
  const res = await api.get<AuditLogRecord[]>('/api/admin/audit-logs', {
    params: { limit },
  });
  return res.data;
}

export async function downloadAdminCsv(table: ExportableTable): Promise<void> {
  const response = await api.get<Blob>(`/api/admin/export/${table}`, {
    responseType: 'blob',
  });
  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `comparex-${table}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}
