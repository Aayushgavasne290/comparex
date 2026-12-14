import { ReactNode } from 'react';
import { Card } from './ui/Card';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-base font-bold tracking-tight text-white shadow-sm">
            CX
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            CompareX
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Compare FDs, loans, and credit cards across Indian banks
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="mb-5">
            <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
          {children}
        </Card>
      </div>
    </div>
  );
}
