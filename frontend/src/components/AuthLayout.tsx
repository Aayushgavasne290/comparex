import { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/**
 * Centered emerald fintech card layout shared by Login and Register pages.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <span className="text-xl font-bold tracking-tight">CX</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            CompareX
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Smart banking comparison for FDs, Loans & Credit Cards
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xl shadow-emerald-950/5 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
