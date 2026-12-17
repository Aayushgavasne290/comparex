interface SpinnerProps {
  label?: string;
  className?: string;
}

export function Spinner({
  label = 'Loading...',
  className = '',
}: SpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 ${className}`}
    >
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent"
      />
      <span>{label}</span>
    </div>
  );
}
