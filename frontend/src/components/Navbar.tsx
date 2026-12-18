import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiErrorMessage } from '../utils/validation';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleLogout = async () => {
    setLogoutError(null);
    setIsLoggingOut(true);
    try {
      await logout();
      setMenuOpen(false);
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

  const homePath = user ? '/dashboard' : '/fd';

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to={homePath}
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              CX
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              CompareX
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {user && (
              <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                Dashboard
              </Link>
            )}
            <Link to="/fd" className={navLinkClass('/fd')}>
              FD Compare
            </Link>
            <Link to="/loans" className={navLinkClass('/loans')}>
              Loan Compare
            </Link>
            {user?.role === 'ADMIN' && (
              <Link to="/admin" className={navLinkClass('/admin')}>
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="text-sm font-medium text-slate-800">
                  {user.name}
                </span>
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
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 md:hidden"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          {user && (
            <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span className="text-sm font-medium text-slate-800">
                {user.name}
              </span>
              <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                {user.role}
              </span>
            </div>
          )}

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {user && (
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className={navLinkClass('/dashboard')}
              >
                Dashboard
              </Link>
            )}
            <Link
              to="/fd"
              onClick={() => setMenuOpen(false)}
              className={navLinkClass('/fd')}
            >
              FD Compare
            </Link>
            <Link
              to="/loans"
              onClick={() => setMenuOpen(false)}
              className={navLinkClass('/loans')}
            >
              Loan Compare
            </Link>
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className={navLinkClass('/admin')}
              >
                Admin
              </Link>
            )}
          </nav>

          <div className="mt-3 flex flex-col gap-2">
            {user ? (
              <Button
                variant="secondary"
                fullWidth
                loading={isLoggingOut}
                loadingText="Logging out..."
                onClick={handleLogout}
              >
                Logout
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Register
                </Link>
              </>
            )}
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
