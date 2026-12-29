import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CompareToolKey } from '../api/siteConfig';
import { useSiteConfig } from '../context/SiteConfigContext';
import { Navbar } from './Navbar';
import { Card } from './ui/Card';
import { CompareXLogo } from './ui/CompareXLogo';

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const { siteConfig } = useSiteConfig();

  if (!siteConfig.visibility.maintenanceMode) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-12 text-center">
      <Card className="w-full max-w-md space-y-4 p-8 shadow-sm">
        <div className="flex justify-center">
          <CompareXLogo theme="light" size="md" />
        </div>
        <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
          Scheduled Maintenance
        </span>
        <h1 className="text-xl font-bold text-slate-900">
          We&apos;ll be right back
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          {siteConfig.visibility.maintenanceMessage}
        </p>
      </Card>
    </div>
  );
}

export function ToolGate({
  tool,
  children,
}: {
  tool: CompareToolKey;
  children: ReactNode;
}) {
  const { siteConfig } = useSiteConfig();
  const toolConfig = siteConfig.visibility.tools[tool];

  if (!toolConfig || toolConfig.enabled) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar />
      <main className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center">
        <Card className="w-full max-w-lg space-y-4 p-8 shadow-sm">
          <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
            Coming Soon / Maintenance
          </span>
          <h1 className="text-xl font-bold text-slate-900">
            This comparison tool is currently unavailable
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            {toolConfig.message}
          </p>
          <div className="pt-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-xl bg-[#0b4ef6] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              Return to Home
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
