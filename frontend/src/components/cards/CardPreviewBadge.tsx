import { BankBadge } from '../loans/BankBadge';

interface CardPreviewBadgeProps {
  bankName: string;
  cardName: string;
  tierLabel: string;
  theme: string;
}

const THEME_GRADIENTS: Record<string, string> = {
  navy: 'from-[#0f2964] via-[#13388a] to-[#0a1a45]',
  blue: 'from-[#02579c] via-[#0467b8] to-[#023e73]',
  slate: 'from-[#182235] via-[#223049] to-[#0f172a]',
  gold: 'from-[#9c7822] via-[#b88f2a] to-[#6e5211]',
  royal: 'from-[#0e2770] via-[#173fb0] to-[#08194a]',
};

export function CardPreviewBadge({
  bankName,
  cardName,
  tierLabel,
  theme,
}: CardPreviewBadgeProps) {
  const gradient = THEME_GRADIENTS[theme] ?? THEME_GRADIENTS.navy;

  return (
    <div
      className={`relative flex h-20 w-32 shrink-0 flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br p-2.5 text-white shadow-sm ${gradient}`}
    >
      <div className="flex items-start justify-between gap-1">
        <BankBadge bankName={bankName} size="sm" />
        <span className="text-[7px] font-semibold uppercase tracking-widest text-white/80">
          {tierLabel}
        </span>
      </div>

      <div>
        <div
          aria-hidden="true"
          className="mb-1 h-2.5 w-3.5 rounded-[3px] bg-gradient-to-br from-amber-200 to-amber-400"
        />
        <p
          title={cardName}
          className="truncate text-[9px] font-semibold tracking-tight text-white/95"
        >
          {cardName}
        </p>
      </div>
    </div>
  );
}
