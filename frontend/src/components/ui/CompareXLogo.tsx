interface CompareXLogoProps {
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

const MARK_SIZE_CLASSES = {
  sm: 'h-9 w-9 p-1',
  md: 'h-10 w-10 p-1',
  lg: 'h-12 w-12 p-1.5',
} as const;

const TEXT_SIZE_CLASSES = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
} as const;

/**
 * Shared CompareX brand mark + wordmark used across navbars, headers, and gates.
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
        className={`flex shrink-0 items-center justify-center rounded-xl shadow-sm ${
          isDark
            ? 'bg-white/95 ring-1 ring-white/20'
            : 'border border-slate-200/90 bg-white'
        } ${MARK_SIZE_CLASSES[size]}`}
      >
        <img
          src="/comparex-mark.png"
          alt="CompareX logo"
          className="h-full w-full object-contain"
        />
      </div>

      <div className="leading-none">
        <span
          className={`font-bold tracking-tight ${TEXT_SIZE_CLASSES[size]} ${
            isDark ? 'text-white' : 'text-[#0a1428] dark:text-white'
          }`}
        >
          Compare
          <span className="bg-gradient-to-tr from-cyan-400 via-[#0b4ef6] to-amber-400 bg-clip-text text-transparent">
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
