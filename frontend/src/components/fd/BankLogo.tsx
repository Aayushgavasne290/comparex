import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface BankLogoProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-20 px-1.5 py-1',
  md: 'h-10 w-24 px-2 py-1.5',
  lg: 'h-12 w-28 px-2.5 py-2',
};

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'BK';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Displays an institution's official vector logo inside a crisp white frame,
 * falling back to clean bank initials when a custom bank has no local logo asset.
 */
export function BankLogo({ src, name, size = 'md' }: BankLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedSrc = resolveMediaUrl(src);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white shadow-sm ${SIZE_CLASSES[size]}`}
    >
      {resolvedSrc && !imgFailed ? (
        <img
          src={resolvedSrc}
          alt={`${name} official logo`}
          className="h-full w-full object-contain"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="text-xs font-bold tracking-tight text-slate-700">
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}
