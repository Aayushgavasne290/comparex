import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchHomeHighlights, HomeHighlights } from '../api/home';
import { HeroSection } from '../components/home/HeroSection';
import { LowerSection } from '../components/home/LowerSection';
import { RbiGuidelinesSection } from '../components/home/RbiGuidelinesSection';
import { SupportedBanksStrip } from '../components/home/SupportedBanksStrip';
import { ToolkitSection } from '../components/home/ToolkitSection';
import { Navbar } from '../components/Navbar';
import { useUserAvatar } from '../components/ui/UserAvatar';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const { avatarChoice } = useUserAvatar(user?.id);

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
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-7 sm:px-6 lg:py-9">
        <HeroSection
          userName={user.name}
          avatarChoice={avatarChoice}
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

        <SupportedBanksStrip />

        <LowerSection
          updates={highlights?.recentUpdates ?? []}
          loading={loading}
        />

        <RbiGuidelinesSection />

        <footer className="pb-4 pt-1 text-center text-xs text-slate-400">
          Sample rates for comparison only. Verify final terms with the
          financial institution.
        </footer>
      </main>
    </div>
  );
}
