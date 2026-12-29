import { AdminAnalyticsResponse } from '../../api/admin';
import { Card } from '../ui/Card';

interface AdminAnalyticsPanelProps {
  analytics: AdminAnalyticsResponse | null;
}

const TOOL_LABELS: Record<'FD' | 'LOAN' | 'CARD', { name: string; color: string }> = {
  FD: { name: 'Fixed Deposits', color: 'bg-emerald-600' },
  LOAN: { name: 'Loans & EMI', color: 'bg-[#0b4ef6]' },
  CARD: { name: 'Credit Cards', color: 'bg-indigo-600' },
};

export function AdminAnalyticsPanel({ analytics }: AdminAnalyticsPanelProps) {
  if (!analytics) {
    return (
      <Card className="p-6 text-xs text-slate-500">
        Loading analytics charts...
      </Card>
    );
  }

  const maxSignup = Math.max(1, ...analytics.signupsPerDay.map((d) => d.count));
  const maxLogin = Math.max(
    1,
    ...analytics.loginsPerDay.map((d) => d.successCount + d.failedCount),
  );
  const totalToolRuns = analytics.toolUsage.reduce((sum, t) => sum + t.count, 0);
  const topTool = analytics.toolUsage[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Signups per Day
              </h2>
              <p className="text-xs text-slate-500">
                Last {analytics.days} days
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              Total:{' '}
              {analytics.signupsPerDay.reduce((sum, d) => sum + d.count, 0)}
            </span>
          </div>

          <div className="mt-6 flex h-44 items-end gap-1.5 border-b border-slate-200 pb-2">
            {analytics.signupsPerDay.map((day) => {
              const heightPct = Math.round((day.count / maxSignup) * 100);
              return (
                <div
                  key={day.date}
                  className="flex flex-1 flex-col items-center justify-end gap-1"
                  title={`${day.label}: ${day.count} signup(s)`}
                >
                  <span className="text-[10px] font-semibold tabular-nums text-slate-500">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div
                    className="w-full max-w-[24px] rounded-t-md bg-emerald-500 transition-all"
                    style={{ height: `${Math.max(day.count > 0 ? 10 : 3, heightPct)}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-400">
            <span>{analytics.signupsPerDay[0]?.label}</span>
            <span>
              {analytics.signupsPerDay[Math.floor(analytics.signupsPerDay.length / 2)]?.label}
            </span>
            <span>
              {analytics.signupsPerDay[analytics.signupsPerDay.length - 1]?.label}
            </span>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Logins per Day
              </h2>
              <p className="text-xs text-slate-500">
                Success vs failed attempts (last {analytics.days} days)
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-slate-600">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0b4ef6]" />
                Success
              </span>
              <span className="flex items-center gap-1 text-slate-600">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Failed
              </span>
            </div>
          </div>

          <div className="mt-6 flex h-44 items-end gap-1.5 border-b border-slate-200 pb-2">
            {analytics.loginsPerDay.map((day) => {
              const total = day.successCount + day.failedCount;
              const successPct = Math.round((day.successCount / maxLogin) * 100);
              const failPct = Math.round((day.failedCount / maxLogin) * 100);
              return (
                <div
                  key={day.date}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-0.5"
                  title={`${day.label}: ${day.successCount} ok, ${day.failedCount} failed`}
                >
                  <span className="text-[10px] font-semibold tabular-nums text-slate-500">
                    {total > 0 ? total : ''}
                  </span>
                  <div className="flex w-full max-w-[24px] flex-1 flex-col justify-end gap-0.5">
                    {day.failedCount > 0 && (
                      <div
                        className="w-full rounded-t-sm bg-rose-500"
                        style={{ height: `${Math.max(6, failPct)}%` }}
                      />
                    )}
                    <div
                      className="w-full rounded-t-md bg-[#0b4ef6]"
                      style={{
                        height: `${
                          day.successCount > 0
                            ? Math.max(8, successPct)
                            : total === 0
                              ? 3
                              : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-400">
            <span>{analytics.loginsPerDay[0]?.label}</span>
            <span>
              {analytics.loginsPerDay[Math.floor(analytics.loginsPerDay.length / 2)]?.label}
            </span>
            <span>
              {analytics.loginsPerDay[analytics.loginsPerDay.length - 1]?.label}
            </span>
          </div>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Most-Used Comparison Tool
            </h2>
            <p className="text-xs text-slate-500">
              Total tracked comparisons across Fixed Deposits, Loans, and Credit Cards.
            </p>
          </div>
          {topTool && topTool.count > 0 && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0b4ef6]">
              Top tool: {TOOL_LABELS[topTool.tool].name} ({topTool.count})
            </span>
          )}
        </div>

        <div className="mt-5 space-y-4">
          {analytics.toolUsage.map((item) => {
            const meta = TOOL_LABELS[item.tool];
            const pct =
              totalToolRuns > 0
                ? Math.round((item.count / totalToolRuns) * 100)
                : 0;
            return (
              <div key={item.tool}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {meta.name}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-600">
                    {item.count} ({pct}%)
                  </span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${meta.color}`}
                    style={{ width: `${Math.max(item.count > 0 ? 4 : 0, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
