import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CompareToolKey } from '../api/siteConfig';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import {
  getPersonaOption,
  getUserDisplayName,
  resolveAvatarConfig,
} from '../utils/identity';
import { extractApiErrorMessage } from '../utils/validation';
import { Alert } from './ui/Alert';
import { CompareXAvatar } from './ui/CompareXAvatar';
import { CompareXLogo } from './ui/CompareXLogo';
import { ThemeToggle } from './ui/ThemeToggle';
import { AnnouncementBanner } from './AnnouncementBanner';
import { AvatarPickerDropdown } from './AvatarPickerDropdown';
import { NotificationBell } from './NotificationBell';

interface NavItemConfig {
  label: string;
  path: string;
  badge?: string;
  toolKey?: CompareToolKey;
}

const NAV_ITEMS: readonly NavItemConfig[] = [
  { label: 'Home', path: '/dashboard' },
  { label: 'Fixed Deposits', path: '/fd-compare', toolKey: 'FD' },
  { label: 'Loans & EMI', path: '/loans', toolKey: 'LOANS' },
  { label: 'Credit Cards', path: '/cards', toolKey: 'CARDS' },
  {
    label: 'AI Assistant',
    path: '/ai-assistant',
    badge: 'AI',
    toolKey: 'AI_ASSISTANT',
  },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { siteConfig } = useSiteConfig();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  if (!user) {
    return null;
  }

  const displayName = getUserDisplayName(user);
  const avatarConfig = resolveAvatarConfig(user);
  const personaOption = getPersonaOption(user.persona);
  const verifiedContactOk = Boolean(user.emailVerified && user.phoneVerified);

  const navItems: readonly NavItemConfig[] = NAV_ITEMS.filter(
    (item) =>
      !item.toolKey ||
      !siteConfig.visibility.tools[item.toolKey] ||
      siteConfig.visibility.tools[item.toolKey].enabled,
  );

  const isActivePath = (path: string) =>
    path === '/dashboard'
      ? location.pathname === '/dashboard' || location.pathname === '/'
      : location.pathname === path;

  const handleLogout = async () => {
    setLogoutError(null);
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setLogoutError(
        extractApiErrorMessage(err, 'Failed to log out. Please try again.'),
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const desktopLinkClass = (path: string) => {
    const active = isActivePath(path);
    return `relative flex h-16 items-center px-1 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] rounded-sm ${
      active
        ? 'font-semibold text-[#155eef] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#155eef]'
        : 'font-medium text-slate-600 hover:text-slate-900'
    }`;
  };

  const mobileLinkClass = (path: string) =>
    `rounded-xl px-3 py-2 text-sm transition ${
      isActivePath(path)
        ? 'bg-blue-50 font-semibold text-[#155eef]'
        : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <>
      <AnnouncementBanner />
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/dashboard"
          className="flex shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
        >
          <CompareXLogo theme="light" size="sm" />
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActivePath(item.path) ? 'page' : undefined}
              className={desktopLinkClass(item.path)}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className="ml-1.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#155eef] ring-1 ring-blue-200/80">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {(!user.emailVerified || !user.phoneVerified) && (
            <Link
              to="/verify-account"
              className="inline-flex items-center rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
            >
              Verify Contact
            </Link>
          )}

          <ThemeToggle />

          <NotificationBell userId={user.id} />

          <AvatarPickerDropdown
            displayName={displayName}
            email={user.email}
            persona={user.persona}
            avatarConfig={avatarConfig}
            verifiedContactOk={verifiedContactOk}
          />

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 text-slate-500"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>{isLoggingOut ? 'Logging out...' : 'Log Out'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] md:hidden"
          >
          {menuOpen ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-5 w-5"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-5 w-5"
            >
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-sm md:hidden">
          <div className="mb-3 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <CompareXAvatar
                  config={avatarConfig}
                  size="sm"
                  label={`${displayName} avatar`}
                  className="ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <span
                    title={displayName}
                    className="block truncate text-sm font-semibold text-slate-800"
                  >
                    {displayName}
                  </span>
                  {personaOption && (
                    <span className="block text-[11px] font-medium text-[#155eef]">
                      {personaOption.label}
                    </span>
                  )}
                </div>
              </div>
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#155eef] hover:bg-blue-50"
              >
                Edit profile
              </Link>
            </div>
          </div>

          <div className="mb-3">
            <NotificationBell userId={user.id} inlineListOnMobile />
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActivePath(item.path) ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`${mobileLinkClass(item.path)} flex items-center justify-between`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#155eef] ring-1 ring-blue-200/80">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
            <Link
              to="/verify-account"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Account Verification
            </Link>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 text-slate-500"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>{isLoggingOut ? 'Logging out...' : 'Log Out'}</span>
            </button>
          </div>
        </div>
      )}

      {logoutError && (
        <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
          <Alert variant="error">{logoutError}</Alert>
        </div>
      )}
    </header>
    </>
  );
}
