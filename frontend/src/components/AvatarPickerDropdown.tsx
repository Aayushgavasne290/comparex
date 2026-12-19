import { useEffect, useRef, useState } from 'react';
import {
  AVATAR_OPTIONS,
  AvatarChoice,
  UserAvatar,
} from './ui/UserAvatar';

interface AvatarPickerDropdownProps {
  userName: string;
  avatarChoice: AvatarChoice;
  onSelect: (choice: AvatarChoice) => void;
}

export function AvatarPickerDropdown({
  userName,
  avatarChoice,
  onSelect,
}: AvatarPickerDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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
        aria-label="Choose profile avatar"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-2 rounded-full border bg-white py-1 pl-1.5 pr-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
          open
            ? 'border-[#155eef]/50 ring-2 ring-[#155eef]/10'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <UserAvatar
          choice={avatarChoice}
          size="sm"
          className="ring-1 ring-slate-200"
        />
        <span
          title={userName}
          className="max-w-[120px] truncate text-sm font-medium text-slate-800"
        >
          {userName}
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
          aria-label="Choose your avatar"
          className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-xl shadow-slate-900/10"
        >
          <p className="px-2.5 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Choose Your Avatar
          </p>

          <div className="space-y-1">
            {AVATAR_OPTIONS.map((option) => {
              const selected = option.id === avatarChoice;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    onSelect(option.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                    selected
                      ? 'bg-blue-50/80 font-semibold text-[#155eef]'
                      : 'font-medium text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <UserAvatar
                      choice={option.id}
                      size="md"
                      className="ring-1 ring-slate-200"
                    />
                    <span>{option.label}</span>
                  </span>

                  {selected && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4 text-[#155eef]"
                    >
                      <polyline points="4 10.5 8 14.5 16 6.5" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
