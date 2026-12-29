import { useEffect, useState } from 'react';
import { getBankInitials, getBankLogoPath } from '../../utils/bankLogos';
import { resolveMediaUrl } from '../../utils/mediaUrl';

interface BankBadgeProps {
  bankName: string;
  logoPath?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-7 w-7 rounded-lg p-1 text-[10px]',
  md: 'h-10 w-10 rounded-xl p-1.5 text-xs',
  lg: 'h-12 w-12 rounded-2xl p-2 text-sm',
} as const;

export function BankBadge({ bankName, logoPath: explicitLogoPath, size = 'md' }: BankBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const logoPath = resolveMediaUrl(explicitLogoPath) || getBankLogoPath(bankName);

  useEffect(() => {
    setImgFailed(false);
  }, [explicitLogoPath, bankName]);

  return (
    <div
      className={`flex shrink-0 items-center justify-center border border-slate-200/90 bg-white shadow-sm ${SIZE_CLASSES[size]}`}
    >
      {logoPath && !imgFailed ? (
        <img
          src={logoPath}
          alt={`${bankName} logo`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <span className="font-bold text-slate-700">
          {getBankInitials(bankName)}
        </span>
      )}
    </div>
  );
}
