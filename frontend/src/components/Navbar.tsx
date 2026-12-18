import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiErrorMessage } from '../utils/validation';
import { Alert } from './ui/Alert';
import { AnimeAvatar, getUserAvatar } from './ui/AnimeAvatar';
import { Button } from './ui/Button';
import { CompareXLogo } from './ui/CompareXLogo';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const avatarId = getUserAvatar(user);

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

  const navLinkClass = (path: string) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-emerald-50 text-emerald-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to="/dashboard"
            className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4ef6]"
          >
            <CompareXLogo theme="light" size="sm" />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            <Link to="/dashboard" className={navLinkClass('/dashboard')}>
              Dashboard
            </Link>
            <Link to="/fd-compare" className={navLinkClass('/fd-compare')}>
              FD Rates
            </Link>
            {user.role === 'ADMIN' && (
              <Link to="/admin" className={navLinkClass('/admin')}>
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
            <AnimeAvatar
              avatarId={avatarId}
              size="sm"
              className="ring-1 ring-slate-200"
            />
            <span className="text-sm font-medium text-slate-800">{user.name}</span>
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-800">
              {user.role}
            </span>
          </div>
          <Button
            variant="secondary"
            loading={isLoggingOut}
            loadingText="Logging out..."
            onClick={handleLogout}
          >
            Logout
          </Button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 md:hidden"
        >
          <span className="text-xs font-semibold">
            {menuOpen ? 'Close' : 'Menu'}
          </span>
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2">
              <AnimeAvatar
                avatarId={avatarId}
                size="sm"
                className="ring-1 ring-slate-200"
              />
              <span className="text-sm font-medium text-slate-800">{user.name}</span>
            </div>
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              {user.role}
            </span>
          </div>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <Link
              to="/dashboard"
              onClick={() => setMenuOpen(false)}
              className={navLinkClass('/dashboard')}
            >
              Dashboard
            </Link>
            <Link
              to="/fd-compare"
              onClick={() => setMenuOpen(false)}
              className={navLinkClass('/fd-compare')}
            >
              FD Rates
            </Link>
            {user.role === 'ADMIN' && (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className={navLinkClass('/admin')}
              >
                Admin
              </Link>
            )}
          </nav>
          <div className="mt-3">
            <Button
              variant="secondary"
              fullWidth
              loading={isLoggingOut}
              loadingText="Logging out..."
              onClick={handleLogout}
            >
              Logout
            </Button>
          </div>
        </div>
      )}

      {logoutError && (
        <div className="mx-auto max-w-5xl px-4 pb-3 sm:px-6">
          <Alert variant="error">{logoutError}</Alert>
        </div>
      )}
    </header>
  );
}
