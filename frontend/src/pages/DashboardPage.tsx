import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchHomeHighlights, HomeHighlights } from '../api/home';
import { HeroSection } from '../components/home/HeroSection';
import { HowWeCalculateSection } from '../components/home/HowWeCalculateSection';
import { LowerSection } from '../components/home/LowerSection';
import { QuickCalculatorsSection } from '../components/home/QuickCalculatorsSection';
import { RateTrendChartSection } from '../components/home/RateTrendChartSection';
import { RbiGuidelinesSection } from '../components/home/RbiGuidelinesSection';
import { SiteFooter } from '../components/home/SiteFooter';
import { SupportedBanksStrip } from '../components/home/SupportedBanksStrip';
import { ToolkitSection } from '../components/home/ToolkitSection';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getUserDisplayName, resolveAvatarConfig } from '../utils/identity';

export function DashboardPage() {
  const { user } = useAuth();
  const { siteConfig } = useSiteConfig();
  const location = useLocation();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const [highlights, setHighlights] = useState<HomeHighlights | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const loadHighlights = useCallback(async (isActive: () => boolean = () => true) => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const data = await fetchHomeHighlights();
      if (isActive()) {
        setHighlights(data);
      }
    } catch {
      if (isActive()) {
        setHighlights(null);
        setLoadFailed(true);
      }
    } finally {
      if (isActive()) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadHighlights(() => active);
    return () => {
      active = false;
    };
  }, [loadHighlights]);

  useEffect(() => {
    if (location.hash === '#rbi-guidelines') {
      const target = document.getElementById('rbi-guidelines');
      target?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />

      <main className="cx-page-enter mx-auto max-w-6xl space-y-10 px-4 py-7 sm:px-6 lg:py-9">
        <HeroSection
          displayName={getUserDisplayName(user)}
          persona={user.persona}
          avatarConfig={resolveAvatarConfig(user)}
          highlights={highlights}
          loading={loading}
        />

        {loadFailed && !loading && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm"
          >
            <span>Could not load live rate highlights right now.</span>
            <button
              type="button"
              onClick={() => loadHighlights()}
              className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#155eef] transition hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
            >
              Retry
            </button>
          </div>
        )}

        <ToolkitSection highlights={highlights} loading={loading} />

        <QuickCalculatorsSection />

        <SupportedBanksStrip />

        <LowerSection
          updates={highlights?.recentUpdates ?? []}
          loading={loading}
        />

        <RateTrendChartSection />

        <HowWeCalculateSection />

        <RbiGuidelinesSection />

        {siteConfig.content.faqs.length > 0 && (
          <section
            aria-label="Frequently Asked Questions"
            className="rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
          >
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
              Frequently Asked Questions
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Common CompareX questions
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {siteConfig.content.faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={`${faq.question}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-slate-900 hover:text-[#155eef]"
                    >
                      <span>{faq.question}</span>
                      <span className="text-slate-400">{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <SiteFooter disclaimer={siteConfig.content.footerDisclaimer} />
      </main>
    </div>
  );
}
