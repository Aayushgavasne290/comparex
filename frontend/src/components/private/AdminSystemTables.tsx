import { useMemo } from 'react';
import {
  AdminComparisonRecord,
  AdminLoginAttemptRecord,
  AdminOtpMetaRecord,
  AdminSiteSettingRecord,
  AuditLogRecord,
  downloadAdminCsv,
} from '../../api/admin';
import { AnnouncementItem } from '../../api/announcements';
import { AdminDataTable, DataTableColumn } from './AdminDataTable';

function formatTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

function formatJsonSide(value: unknown): string {
  if (value === undefined || value === null) return '—';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function AdminAuditLogsPanel({ logs }: { logs: AuditLogRecord[] }) {
  const entityOptions = useMemo(() => {
    const types = Array.from(new Set(logs.map((l) => l.entityType))).sort();
    return types.map((t) => ({ value: t, label: t }));
  }, [logs]);

  const columns: DataTableColumn<AuditLogRecord>[] = [
    {
      key: 'createdAt',
      label: 'When',
      sortValue: (r) => r.createdAt,
      cellClassName: 'py-2.5 pr-3 whitespace-nowrap text-slate-500',
      render: (log) => formatTimestamp(log.createdAt),
    },
    {
      key: 'actorEmail',
      label: 'Admin',
      sortValue: (r) => r.actorEmail,
      cellClassName: 'px-3 py-2.5 font-medium text-slate-800',
      render: (log) => log.actorEmail,
    },
    {
      key: 'action',
      label: 'Action',
      sortValue: (r) => r.action,
      render: (log) => (
        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
          {log.action}
        </span>
      ),
    },
    {
      key: 'entityType',
      label: 'Target',
      sortValue: (r) => r.entityType,
      cellClassName: 'px-3 py-2.5 text-slate-600',
      render: (log) => log.entityType,
    },
    {
      key: 'summary',
      label: 'Summary',
      sortValue: (r) => r.summary,
      cellClassName: 'px-3 py-2.5 text-slate-700',
      render: (log) => log.summary,
    },
    {
      key: 'before',
      label: 'Old Value',
      cellClassName: 'max-w-[180px] truncate px-3 py-2.5 font-mono text-[11px] text-slate-500',
      render: (log) => (
        <span title={formatJsonSide(log.changes?.before)}>
          {formatJsonSide(log.changes?.before)}
        </span>
      ),
    },
    {
      key: 'after',
      label: 'New Value',
      cellClassName: 'max-w-[180px] truncate px-3 py-2.5 font-mono text-[11px] text-emerald-700',
      render: (log) => (
        <span title={formatJsonSide(log.changes?.after)}>
          {formatJsonSide(log.changes?.after)}
        </span>
      ),
    },
    {
      key: 'ipAddress',
      label: 'IP',
      sortValue: (r) => r.ipAddress ?? '',
      headerClassName: 'py-2.5 pl-3 text-right font-semibold',
      cellClassName: 'py-2.5 pl-3 text-right font-mono text-[11px] text-slate-400',
      render: (log) => log.ipAddress || '—',
    },
  ];

  return (
    <AdminDataTable
      title="Audit Log (audit_logs)"
      subtitle="Immutable record of admin actions (old value, new value, actor, timestamp). Entries cannot be edited or deleted."
      rows={logs}
      rowKey={(row) => row.id}
      columns={columns}
      minWidthClass="min-w-[980px]"
      searchPlaceholder="Search admin email, action, or summary..."
      searchText={(r) => `${r.actorEmail} ${r.action} ${r.entityType} ${r.summary}`}
      filters={[
        {
          id: 'entityType',
          label: 'Target',
          options: entityOptions,
          matches: (row, val) => row.entityType === val,
        },
      ]}
      defaultSortKey="createdAt"
      defaultSortDir="DESC"
      onExportCsv={() => downloadAdminCsv('audit-logs')}
      exportLabel="Export Audit CSV"
    />
  );
}

export function AdminComparisonsPanel({
  comparisons,
}: {
  comparisons: AdminComparisonRecord[];
}) {
  const columns: DataTableColumn<AdminComparisonRecord>[] = [
    {
      key: 'createdAt',
      label: 'Date',
      sortValue: (r) => r.createdAt,
      cellClassName: 'py-2.5 pr-3 whitespace-nowrap text-slate-500',
      render: (row) => formatTimestamp(row.createdAt),
    },
    {
      key: 'user',
      label: 'User',
      sortValue: (r) => r.userEmail ?? 'Guest',
      render: (row) =>
        row.userEmail ? (
          <div>
            <p className="font-semibold text-slate-800">{row.userName || row.userEmail}</p>
            <p className="text-[11px] text-slate-500">{row.userEmail}</p>
          </div>
        ) : (
          <span className="text-slate-400">Guest session</span>
        ),
    },
    {
      key: 'toolType',
      label: 'Tool',
      sortValue: (r) => r.toolType,
      render: (row) => (
        <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0b4ef6]">
          {row.toolType}
        </span>
      ),
    },
    {
      key: 'summary',
      label: 'Comparison Parameters',
      sortValue: (r) => r.summary,
      cellClassName: 'px-3 py-2.5 text-slate-700',
      render: (row) => row.summary,
    },
  ];

  return (
    <AdminDataTable
      title="Comparison Activity (comparison_activity)"
      subtitle="FD, Loan, and Credit Card comparisons recorded across user sessions."
      rows={comparisons}
      rowKey={(row) => row.id}
      columns={columns}
      minWidthClass="min-w-[760px]"
      searchPlaceholder="Search user email or comparison summary..."
      searchText={(r) => `${r.userEmail ?? 'Guest'} ${r.userName ?? ''} ${r.toolType} ${r.summary}`}
      filters={[
        {
          id: 'toolType',
          label: 'Tool',
          options: [
            { value: 'FD', label: 'FD' },
            { value: 'LOAN', label: 'LOAN' },
            { value: 'CARD', label: 'CARD' },
          ],
          matches: (row, val) => row.toolType === val,
        },
      ]}
      defaultSortKey="createdAt"
      defaultSortDir="DESC"
      onExportCsv={() => downloadAdminCsv('comparison-activity')}
    />
  );
}

export function AdminOtpCodesPanel({
  otpCodes,
}: {
  otpCodes: AdminOtpMetaRecord[];
}) {
  const columns: DataTableColumn<AdminOtpMetaRecord>[] = [
    {
      key: 'createdAt',
      label: 'Issued At',
      sortValue: (r) => r.createdAt,
      cellClassName: 'py-2.5 pr-3 whitespace-nowrap text-slate-500',
      render: (row) => formatTimestamp(row.createdAt),
    },
    {
      key: 'purpose',
      label: 'Purpose',
      sortValue: (r) => r.purpose,
      render: (row) => (
        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
          {row.purpose}
        </span>
      ),
    },
    {
      key: 'channel',
      label: 'Channel',
      sortValue: (r) => r.channel,
      cellClassName: 'px-3 py-2.5 font-medium text-slate-700',
      render: (row) => row.channel,
    },
    {
      key: 'maskedTarget',
      label: 'Target (Masked)',
      sortValue: (r) => r.maskedTarget,
      cellClassName: 'px-3 py-2.5 font-mono text-[11px] text-slate-700',
      render: (row) => row.maskedTarget,
    },
    {
      key: 'attempts',
      label: 'Attempts',
      sortValue: (r) => r.attempts,
      cellClassName: 'px-3 py-2.5 tabular-nums text-slate-700',
      render: (row) => row.attempts,
    },
    {
      key: 'used',
      label: 'Used',
      sortValue: (r) => r.used,
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            row.used ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
          }`}
        >
          {row.used ? 'Used' : 'Unused'}
        </span>
      ),
    },
    {
      key: 'expiresAt',
      label: 'Expires',
      sortValue: (r) => r.expiresAt,
      cellClassName: 'px-3 py-2.5 whitespace-nowrap text-slate-500',
      render: (row) => formatTimestamp(row.expiresAt),
    },
    {
      key: 'requestIp',
      label: 'IP',
      sortValue: (r) => r.requestIp ?? '',
      cellClassName: 'py-2.5 pl-3 font-mono text-[11px] text-slate-500',
      render: (row) => row.requestIp || '—',
    },
  ];

  return (
    <AdminDataTable
      title="OTP Verification Logs (otp_codes)"
      subtitle="Metadata view only: code_hash and plaintext OTP values are excluded and targets are masked."
      rows={otpCodes}
      rowKey={(row) => row.id}
      columns={columns}
      minWidthClass="min-w-[880px]"
      searchPlaceholder="Search purpose, channel, masked target, or IP..."
      searchText={(r) => `${r.purpose} ${r.channel} ${r.maskedTarget} ${r.requestIp ?? ''}`}
      filters={[
        {
          id: 'purpose',
          label: 'Purpose',
          options: [
            { value: 'SIGNUP', label: 'SIGNUP' },
            { value: 'RESET_PASSWORD', label: 'RESET_PASSWORD' },
            { value: 'VERIFY_ACCOUNT', label: 'VERIFY_ACCOUNT' },
            { value: 'ADMIN_LOGIN', label: 'ADMIN_LOGIN' },
          ],
          matches: (row, val) => row.purpose === val,
        },
        {
          id: 'used',
          label: 'State',
          options: [
            { value: 'USED', label: 'Used' },
            { value: 'UNUSED', label: 'Unused' },
          ],
          matches: (row, val) => (val === 'USED' ? row.used : !row.used),
        },
      ]}
      defaultSortKey="createdAt"
      defaultSortDir="DESC"
      onExportCsv={() => downloadAdminCsv('otp-codes')}
    />
  );
}

export function AdminLoginAttemptsPanel({
  attempts,
}: {
  attempts: AdminLoginAttemptRecord[];
}) {
  const columns: DataTableColumn<AdminLoginAttemptRecord>[] = [
    {
      key: 'email',
      label: 'Email',
      sortValue: (r) => r.email,
      cellClassName: 'py-2.5 pr-3 font-medium text-slate-900',
      render: (row) => row.email,
    },
    {
      key: 'ipAddress',
      label: 'IP Address',
      sortValue: (r) => r.ipAddress ?? '',
      cellClassName: 'px-3 py-2.5 font-mono text-[11px] text-slate-600',
      render: (row) => row.ipAddress || '—',
    },
    {
      key: 'failedAttempts',
      label: 'Failed Attempts',
      sortValue: (r) => r.failedAttempts,
      cellClassName: 'px-3 py-2.5 font-semibold tabular-nums text-slate-800',
      render: (row) => row.failedAttempts,
    },
    {
      key: 'lockedUntil',
      label: 'Lockout Status',
      sortValue: (r) => r.lockedUntil ?? '',
      render: (row) => {
        const locked = Boolean(row.lockedUntil && new Date(row.lockedUntil) > new Date());
        return locked ? (
          <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
            Locked until {formatTimestamp(row.lockedUntil)}
          </span>
        ) : (
          <span className="text-slate-500">Not locked</span>
        );
      },
    },
    {
      key: 'lastAttemptAt',
      label: 'Last Attempt',
      sortValue: (r) => r.lastAttemptAt ?? '',
      cellClassName: 'px-3 py-2.5 whitespace-nowrap text-slate-500',
      render: (row) => formatTimestamp(row.lastAttemptAt),
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      sortValue: (r) => r.updatedAt,
      cellClassName: 'py-2.5 pl-3 whitespace-nowrap text-slate-500',
      render: (row) => formatTimestamp(row.updatedAt),
    },
  ];

  return (
    <AdminDataTable
      title="Admin Lockout Tracker (admin_login_attempts)"
      subtitle="Tracks failed login counters and temporary 15-minute lockouts per email and IP."
      rows={attempts}
      rowKey={(row) => row.id}
      columns={columns}
      minWidthClass="min-w-[780px]"
      searchPlaceholder="Search email or IP..."
      searchText={(r) => `${r.email} ${r.ipAddress ?? ''}`}
      defaultSortKey="updatedAt"
      defaultSortDir="DESC"
      onExportCsv={() => downloadAdminCsv('login-attempts')}
    />
  );
}

export function AdminSiteSettingsPanel({
  settings,
  announcements,
}: {
  settings: AdminSiteSettingRecord[];
  announcements: AnnouncementItem[];
}) {
  const settingColumns: DataTableColumn<AdminSiteSettingRecord>[] = [
    {
      key: 'key',
      label: 'Setting Key',
      sortValue: (r) => r.key,
      cellClassName: 'py-2.5 pr-3 font-mono text-[11px] font-semibold text-slate-800',
      render: (row) => row.key,
    },
    {
      key: 'value',
      label: 'Stored Value',
      sortValue: (r) => r.value ?? '',
      cellClassName: 'max-w-[360px] truncate px-3 py-2.5 text-slate-700',
      render: (row) => (
        <span title={row.value ?? ''}>{row.value ?? '—'}</span>
      ),
    },
    {
      key: 'updatedBy',
      label: 'Updated By',
      sortValue: (r) => r.updatedBy ?? '',
      cellClassName: 'px-3 py-2.5 text-slate-600',
      render: (row) => row.updatedBy || '—',
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      sortValue: (r) => r.updatedAt,
      cellClassName: 'py-2.5 pl-3 whitespace-nowrap text-slate-500',
      render: (row) => formatTimestamp(row.updatedAt),
    },
  ];

  const announcementColumns: DataTableColumn<AnnouncementItem>[] = [
    {
      key: 'title',
      label: 'Title',
      sortValue: (r) => r.title,
      cellClassName: 'py-2.5 pr-3 font-semibold text-slate-900',
      render: (row) => row.title,
    },
    {
      key: 'type',
      label: 'Type',
      sortValue: (r) => r.type,
      render: (row) => (
        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
          {row.type}
        </span>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      sortValue: (r) => r.isActive,
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            row.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
          }`}
        >
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'message',
      label: 'Message',
      cellClassName: 'max-w-[300px] truncate px-3 py-2.5 text-slate-600',
      render: (row) => row.message,
    },
    {
      key: 'createdAt',
      label: 'Created',
      sortValue: (r) => r.createdAt,
      cellClassName: 'py-2.5 pl-3 whitespace-nowrap text-slate-500',
      render: (row) => formatTimestamp(row.createdAt),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminDataTable
        title="Site Settings Table (site_settings)"
        subtitle="CMS keys and feature settings stored in PostgreSQL."
        rows={settings}
        rowKey={(row) => row.key}
        columns={settingColumns}
        minWidthClass="min-w-[680px]"
        searchPlaceholder="Search setting key or value..."
        searchText={(r) => `${r.key} ${r.value ?? ''} ${r.updatedBy ?? ''}`}
        defaultSortKey="key"
        defaultSortDir="ASC"
        onExportCsv={() => downloadAdminCsv('site-settings')}
      />

      <AdminDataTable
        title="Announcements Table (announcements)"
        subtitle="Banner & broadcast notices table."
        rows={announcements}
        rowKey={(row) => row.id}
        columns={announcementColumns}
        minWidthClass="min-w-[740px]"
        searchPlaceholder="Search announcement title or message..."
        searchText={(r) => `${r.title} ${r.message} ${r.type}`}
        filters={[
          {
            id: 'isActive',
            label: 'Status',
            options: [
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
            ],
            matches: (row, val) => (val === 'ACTIVE' ? row.isActive : !row.isActive),
          },
        ]}
        defaultSortKey="createdAt"
        defaultSortDir="DESC"
        onExportCsv={() => downloadAdminCsv('announcements')}
      />
    </div>
  );
}
