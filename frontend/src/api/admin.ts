import { User, UserRole } from '../types/auth';
import api from './axios';
import { PublicSiteConfig, SiteContentConfig, SiteVisibilityConfig } from './siteConfig';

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
  activeUsersToday: number;
  failedLoginsToday: number;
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
  lastLogin: string | null;
  lastSeen: string | null;
  isOnline: boolean;
  totalLogins: number;
  passwordSet: boolean;
  passwordChangedAt: string | null;
  createdAt: string;
}

export interface AdminComparisonRecord {
  id: string;
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  toolType: string;
  summary: string;
  createdAt: string;
}

export interface AdminOtpMetaRecord {
  id: string;
  userId: string | null;
  purpose: string;
  channel: string;
  maskedTarget: string;
  attempts: number;
  expiresAt: string;
  used: boolean;
  usedAt: string | null;
  requestIp: string | null;
  createdAt: string;
}

export interface AdminLoginAttemptRecord {
  id: string;
  email: string;
  ipAddress: string | null;
  failedAttempts: number;
  lockedUntil: string | null;
  lastAttemptAt: string | null;
  updatedAt: string;
}

export interface AdminSiteSettingRecord {
  key: string;
  value: string | null;
  updatedBy: string | null;
  updatedAt: string;
}

export interface HomeVerifiedSetting {
  verifiedText: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface LoginActivityRecord {
  id: string;
  userId: string | null;
  email: string;
  eventType: string;
  loginTime: string;
  logoutTime: string | null;
  ipAddress: string | null;
  browserDevice: string | null;
  success: boolean;
  failureReason: string | null;
}

export interface PaginatedLoginActivityResponse {
  items: LoginActivityRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminUserDetailResponse {
  user: AdminUserRecord;
  loginHistory: LoginActivityRecord[];
  comparisons: Array<{
    id: string;
    toolType: string;
    summary: string;
    createdAt: string;
  }>;
}

export interface AdminAnalyticsResponse {
  days: number;
  signupsPerDay: Array<{ date: string; label: string; count: number }>;
  loginsPerDay: Array<{
    date: string;
    label: string;
    successCount: number;
    failedCount: number;
  }>;
  toolUsage: Array<{ tool: 'FD' | 'LOAN' | 'CARD'; count: number }>;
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
  cardImageUrl: string | null;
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
  | 'rewards'
  | 'audit-logs'
  | 'login-activity'
  | 'announcements'
  | 'comparison-activity'
  | 'otp-codes'
  | 'login-attempts'
  | 'site-settings';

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
  sortBy?:
    | 'createdAt'
    | 'lastLogin'
    | 'lastSeen'
    | 'totalLogins'
    | 'name'
    | 'email'
    | 'role'
    | 'isBlocked';
  sortDir?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
}): Promise<PaginatedUsersResponse> {
  const res = await api.get<PaginatedUsersResponse>('/api/admin/users', {
    params,
  });
  return res.data;
}

export async function fetchAdminUserDetail(
  id: string,
): Promise<AdminUserDetailResponse> {
  const res = await api.get<AdminUserDetailResponse>(`/api/admin/users/${id}`);
  return res.data;
}

export async function fetchAdminLoginActivity(params: {
  email?: string;
  dateFrom?: string;
  dateTo?: string;
  eventType?: string;
  status?: string;
  sortBy?: 'loginTime' | 'email' | 'eventType' | 'success';
  sortDir?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
}): Promise<PaginatedLoginActivityResponse> {
  const res = await api.get<PaginatedLoginActivityResponse>(
    '/api/admin/login-activity',
    { params },
  );
  return res.data;
}

export async function fetchAdminAnalytics(
  days = 14,
): Promise<AdminAnalyticsResponse> {
  const res = await api.get<AdminAnalyticsResponse>('/api/admin/analytics', {
    params: { days },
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

export async function sendAdminPasswordResetLink(
  id: string,
): Promise<{ message: string }> {
  const res = await api.post<{ message: string }>(
    `/api/admin/users/${id}/send-password-reset`,
  );
  return res.data;
}

export async function forceLogoutAdminUser(
  id: string,
): Promise<{ message: string }> {
  const res = await api.post<{ message: string }>(
    `/api/admin/users/${id}/force-logout`,
  );
  return res.data;
}

export async function resendAdminUserVerification(
  id: string,
): Promise<{ message: string }> {
  const res = await api.post<{ message: string }>(
    `/api/admin/users/${id}/resend-verification`,
  );
  return res.data;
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

export async function restoreAdminBank(id: string): Promise<AdminBankRecord> {
  const res = await api.patch<AdminBankRecord>(`/api/admin/banks/${id}/restore`);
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

export async function restoreAdminFdProduct(id: string): Promise<AdminFdRecord> {
  const res = await api.patch<AdminFdRecord>(`/api/admin/fd-products/${id}/restore`);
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

export async function restoreAdminLoanProduct(
  id: string,
): Promise<AdminLoanRecord> {
  const res = await api.patch<AdminLoanRecord>(`/api/admin/loan-products/${id}/restore`);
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

export async function restoreAdminCard(id: string): Promise<AdminCardRecord> {
  const res = await api.patch<AdminCardRecord>(`/api/admin/cards/${id}/restore`);
  return res.data;
}

export async function bulkUpdateAdminRates(payload: {
  bankId: string;
  productType: 'FD' | 'LOAN';
  categoryOrLoanType?: string;
  mode: 'DELTA' | 'SET';
  value: number;
  lastVerified?: string | null;
  sourceUrl?: string | null;
}): Promise<{ updatedCount: number; bankName: string; productType: 'FD' | 'LOAN' }> {
  const res = await api.post('/api/admin/bulk/rates', payload);
  return res.data;
}

export async function previewAdminCsvImport(payload: {
  target: 'FD' | 'LOAN';
  csvText: string;
}): Promise<CsvImportPreviewResult> {
  const res = await api.post<CsvImportPreviewResult>('/api/admin/import/preview', payload);
  return res.data;
}

export async function commitAdminCsvImport(payload: {
  target: 'FD' | 'LOAN';
  csvText: string;
}): Promise<{ createdCount: number; updatedCount: number; totalSaved: number }> {
  const res = await api.post('/api/admin/import/commit', payload);
  return res.data;
}

export async function fetchAdminSiteConfig(): Promise<PublicSiteConfig> {
  const res = await api.get<PublicSiteConfig>('/api/admin/site-config');
  return res.data;
}

export async function updateAdminSiteContent(
  payload: SiteContentConfig,
): Promise<PublicSiteConfig> {
  const res = await api.patch<PublicSiteConfig>(
    '/api/admin/site-config/content',
    payload,
  );
  return res.data;
}

export async function updateAdminSiteVisibility(
  payload: SiteVisibilityConfig,
): Promise<PublicSiteConfig> {
  const res = await api.patch<PublicSiteConfig>(
    '/api/admin/site-config/visibility',
    payload,
  );
  return res.data;
}

export async function uploadAdminImage(
  file: File,
): Promise<{ url: string; mime: string; size: number }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post<{ url: string; mime: string; size: number }>(
    '/api/admin/uploads/image',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  );
  return res.data;
}

export async function fetchAdminAuditLogs(limit = 500): Promise<AuditLogRecord[]> {
  const res = await api.get<AuditLogRecord[]>('/api/admin/audit-logs', {
    params: { limit },
  });
  return res.data;
}

export async function fetchAdminComparisonActivity(
  limit = 500,
): Promise<AdminComparisonRecord[]> {
  const res = await api.get<AdminComparisonRecord[]>(
    '/api/admin/comparison-activity',
    { params: { limit } },
  );
  return res.data;
}

export async function fetchAdminOtpCodes(
  limit = 500,
): Promise<AdminOtpMetaRecord[]> {
  const res = await api.get<AdminOtpMetaRecord[]>('/api/admin/otp-codes', {
    params: { limit },
  });
  return res.data;
}

export async function fetchAdminLoginAttempts(
  limit = 500,
): Promise<AdminLoginAttemptRecord[]> {
  const res = await api.get<AdminLoginAttemptRecord[]>(
    '/api/admin/login-attempts',
    { params: { limit } },
  );
  return res.data;
}

export async function fetchAdminSiteSettings(): Promise<AdminSiteSettingRecord[]> {
  const res = await api.get<AdminSiteSettingRecord[]>(
    '/api/admin/site-settings',
  );
  return res.data;
}

export async function fetchAdminHomeVerifiedSetting(): Promise<HomeVerifiedSetting> {
  const res = await api.get<HomeVerifiedSetting>(
    '/api/admin/site-settings/home-verified',
  );
  return res.data;
}

export async function updateAdminHomeVerifiedSetting(
  verifiedText: string | null,
): Promise<HomeVerifiedSetting> {
  const res = await api.patch<HomeVerifiedSetting>(
    '/api/admin/site-settings/home-verified',
    { verifiedText },
  );
  return res.data;
}

export interface CsvImportPreviewRow {
  rowNumber: number;
  valid: boolean;
  operation: 'CREATE' | 'UPDATE' | 'ERROR';
  summary: string;
  error: string | null;
}

export interface CsvImportPreviewResult {
  target: 'FD' | 'LOAN';
  totalRows: number;
  validCount: number;
  invalidCount: number;
  rows: CsvImportPreviewRow[];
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
