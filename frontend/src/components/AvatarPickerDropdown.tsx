import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AvatarConfig, PersonaId } from '../types/auth';
import { getPersonaOption } from '../utils/identity';
import { CompareXAvatar } from './ui/CompareXAvatar';

interface AvatarPickerDropdownProps {
  displayName: string;
  email: string;
  persona?: PersonaId | null;
  avatarConfig: AvatarConfig;
  verifiedContactOk: boolean;
}

export function AvatarPickerDropdown({
  displayName,
  email,
  persona,
  avatarConfig,
  verifiedContactOk,
}: AvatarPickerDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const personaOption = getPersonaOption(persona);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-2 rounded-full border bg-white py-1 pl-1.5 pr-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] dark:bg-slate-900 dark:border-slate-700 ${
          open
            ? 'border-[#155eef]/50 ring-2 ring-[#155eef]/10'
            : 'border-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
        }`}
      >
        <CompareXAvatar
          config={avatarConfig}
          size="sm"
          label={`${displayName} avatar`}
          className="ring-1 ring-slate-200 dark:ring-slate-700"
        />
        <span
          title={displayName}
          className="max-w-[130px] truncate text-sm font-medium text-slate-800 dark:text-slate-100"
        >
          {displayName}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`h-4 w-4 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Profile options"
          className="absolute right-0 mt-2.5 w-68 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
            <CompareXAvatar
              config={avatarConfig}
              size="md"
              shape="rounded"
              label={`${displayName} profile avatar`}
              className="ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {displayName}
              </p>
              <p className="truncate text-xs text-slate-500">{email}</p>
              {personaOption && (
                <span
                  className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${personaOption.badgeClass}`}
                >
                  {personaOption.label}
                </span>
              )}
            </div>
          </div>

          <div className="mt-2 space-y-1">
            <Link
              role="menuitem"
              to="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-blue-50/70 hover:text-[#155eef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span>Edit Profile &amp; Avatar</span>
              <span aria-hidden="true" className="text-xs text-slate-400">
                &rarr;
              </span>
            </Link>

            <Link
              role="menuitem"
              to="/verify-account"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <span>Account Verification</span>
              {!verifiedContactOk && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Pending
                </span>
              )}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
