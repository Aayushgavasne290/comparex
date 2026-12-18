export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  label?: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  activeClassName?: string;
  itemClassName?: string;
}

/**
 * Accessible horizontal segmented pill control shared across auth selectors.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  activeClassName = 'bg-white text-[#0b4ef6] shadow-sm font-semibold',
  itemClassName = 'text-xs sm:text-sm',
}: SegmentedControlProps<T>) {
  return (
    <div>
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">
          {label}
        </span>
      )}
      <div
        role="group"
        aria-label={label}
        className="grid gap-1 rounded-xl border border-slate-200/70 bg-slate-100/80 p-1"
        style={{
          gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        }}
      >
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-label={option.ariaLabel}
              aria-pressed={isSelected}
              onClick={() => onChange(option.value)}
              className={`rounded-lg px-2 py-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4ef6] ${itemClassName} ${
                isSelected
                  ? activeClassName
                  : 'font-medium text-slate-600 hover:text-slate-900'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
