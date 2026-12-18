interface BankLogoProps {
  src: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-20 px-1.5 py-1',
  md: 'h-10 w-24 px-2 py-1.5',
  lg: 'h-12 w-28 px-2.5 py-2',
};

/**
 * Displays an institution's official vector logo inside a crisp white frame.
 */
export function BankLogo({ src, name, size = 'md' }: BankLogoProps) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white shadow-sm ${SIZE_CLASSES[size]}`}
    >
      <img
        src={src}
        alt={`${name} official logo`}
        className="h-full w-full object-contain"
        loading="lazy"
      />
    </div>
  );
}
