interface CompareXLogoProps {
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

const MARK_SIZE_CLASSES = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
  lg: 'h-11 w-11',
} as const;

const ICON_SIZE_CLASSES = {
  sm: 'h-5 w-5',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
} as const;

const TEXT_SIZE_CLASSES = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
} as const;

/**
 * Shared CompareX brand mark + wordmark used across navbars and auth headers.
 */
export function CompareXLogo({
  theme = 'light',
  size = 'md',
  showTagline = false,
}: CompareXLogoProps) {
  const isDark = theme === 'dark';

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl bg-[#155eef] text-white shadow-sm ${MARK_SIZE_CLASSES[size]}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={ICON_SIZE_CLASSES[size]}
        >
          <path d="M7 8h11l-3-3" />
          <path d="M17 16H6l3 3" />
        </svg>
      </div>

      <div className="leading-none">
        <span
          className={`font-bold tracking-tight ${TEXT_SIZE_CLASSES[size]} ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}
        >
          Compare
          <span className={isDark ? 'text-[#60a5fa]' : 'text-[#155eef]'}>
            X
          </span>
        </span>
        {showTagline && (
          <p
            className={`mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] ${
              isDark ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Credit Cards · Banking · Comparison
          </p>
        )}
      </div>
    </div>
  );
}
