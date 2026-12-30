import { Link } from 'react-router-dom';
import { CompareXLogo } from '../ui/CompareXLogo';

interface SiteFooterProps {
  disclaimer: string;
}

export function SiteFooter({ disclaimer }: SiteFooterProps) {
  return (
    <footer
      aria-label="CompareX site footer"
      className="relative overflow-hidden rounded-[24px] bg-[#0f172a] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8 lg:p-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#2563eb]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div className="relative z-10 space-y-8">
        <div className="grid gap-8 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="space-y-4">
            <CompareXLogo theme="dark" size="md" />
            <p className="max-w-md text-sm leading-relaxed text-slate-300">
              An all-inclusive financial comparison platform for Indian Fixed
              Deposits, bank savings accounts, Loan EMIs, and Credit Card
              rewards—built for clarity before you commit.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                'Verified Rate Methodology',
                'DICGC ₹5L Awareness',
                'RBI Consumer Safeguards',
              ].map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-slate-300"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                  />
                  {badge}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-300">
              Comparison Tools
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link
                  to="/fd-compare"
                  className="transition hover:text-white hover:underline"
                >
                  Fixed Deposits &amp; Savings Rates
                </Link>
              </li>
              <li>
                <Link
                  to="/loans"
                  className="transition hover:text-white hover:underline"
                >
                  Loans &amp; EMI Comparison
                </Link>
              </li>
              <li>
                <Link
                  to="/cards"
                  className="transition hover:text-white hover:underline"
                >
                  Credit Card Benefit Matcher
                </Link>
              </li>
              <li>
                <Link
                  to="/ai-assistant"
                  className="transition hover:text-white hover:underline"
                >
                  CompareX AI Assistant
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-300">
              Rules &amp; Protection
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link
                  to="/dashboard#rbi-guidelines"
                  className="transition hover:text-white hover:underline"
                >
                  RBI Consumer Guidelines
                </Link>
              </li>
              <li>
                <a
                  href="/docs/rbi-consumer-guidelines-handbook.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white hover:underline"
                >
                  RBI Handbook PDF ↗
                </a>
              </li>
              <li>
                <a
                  href="https://www.dicgc.org.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white hover:underline"
                >
                  DICGC Deposit Insurance ↗
                </a>
              </li>
              <li>
                <a
                  href="https://cms.rbi.org.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white hover:underline"
                >
                  RBI Ombudsman Portal ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p className="max-w-2xl leading-relaxed">{disclaimer}</p>
          <div className="flex shrink-0 items-center gap-2 font-semibold text-slate-300">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-blue-500/20 text-blue-300">
              ✓
            </span>
            <span>&copy; 2026 CompareX Inc. All rights reserved.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
