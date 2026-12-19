import { useEffect, useState } from 'react';
import { fetchHomeHighlights, HomeHighlights } from '../api/home';
import { HeroSection } from '../components/home/HeroSection';
import { LowerSection } from '../components/home/LowerSection';
import { ToolkitSection } from '../components/home/ToolkitSection';
import { Navbar } from '../components/Navbar';
import { useUserAvatar } from '../components/ui/UserAvatar';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();
  const { avatarChoice } = useUserAvatar(user?.id);

  const [highlights, setHighlights] = useState<HomeHighlights | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadHighlights = async () => {
      try {
        const data = await fetchHomeHighlights();
        if (active) {
          setHighlights(data);
        }
      } catch {
        if (active) {
          setHighlights(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadHighlights();

    return () => {
      active = false;
    };
  }, []);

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

        <ToolkitSection highlights={highlights} loading={loading} />

        <LowerSection
          updates={highlights?.recentUpdates ?? []}
          loading={loading}
        />

        <footer className="pb-4 pt-1 text-center text-xs text-slate-400">
          Sample rates for comparison only. Verify final terms with the
          financial institution.
        </footer>
      </main>
    </div>
  );
}
