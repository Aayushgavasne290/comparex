import { AvatarConfig, DEFAULT_AVATAR_CONFIG } from '../../types/auth';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
type AvatarShape = 'circle' | 'rounded';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-20 w-20',
  '2xl': 'h-28 w-28',
};

interface CompareXAvatarProps {
  config?: AvatarConfig | null;
  size?: AvatarSize;
  shape?: AvatarShape;
  label?: string;
  className?: string;
}

/**
 * Pure local SVG avatar builder renderer with zero external image dependencies.
 */
export function CompareXAvatar({
  config,
  size = 'md',
  shape = 'circle',
  label = 'CompareX profile avatar',
  className = '',
}: CompareXAvatarProps) {
  const c = config ?? DEFAULT_AVATAR_CONFIG;
  const shapeClass = shape === 'rounded' ? 'rounded-2xl' : 'rounded-full';

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      className={`shrink-0 transition-transform duration-300 ${SIZE_CLASSES[size]} ${shapeClass} ${className}`}
    >
      {/* Background & soft ambient highlights */}
      <rect width="80" height="80" rx={shape === 'rounded' ? 20 : 40} fill={c.bgColor} />
      <circle cx="62" cy="18" r="14" fill="#ffffff" opacity="0.35" />
      <circle cx="16" cy="64" r="10" fill="#ffffff" opacity="0.25" />

      {/* Back Hair Layer */}
      {c.character === 'ARIA' && (
        <path
          d="M19 36C15 47 16 61 22 68H58C64 61 65 47 61 36C57 22 23 22 19 36Z"
          fill={c.hairColor}
        />
      )}
      {c.character === 'ZARA' && (
        <>
          <circle cx="18" cy="24" r="9.5" fill={c.hairColor} />
          <circle cx="62" cy="24" r="9.5" fill={c.hairColor} />
          <circle cx="18" cy="24" r="6" fill="#ffffff" opacity="0.12" />
          <circle cx="62" cy="24" r="6" fill="#ffffff" opacity="0.12" />
        </>
      )}

      {/* Shoulders & Outfit */}
      <path
        d="M17 77C20 60 28 55 40 55C52 55 60 60 63 77Z"
        fill={c.outfitColor}
      />
      <path
        d="M32 56L40 66L48 56Z"
        fill="#ffffff"
        opacity="0.9"
      />
      {/* Neck */}
      <rect x="35" y="50" width="10" height="9" rx="4" fill={c.skinTone} />

      {/* Scarf accessory sits over collar */}
      {c.accessory === 'SCARF' && (
        <g>
          <path
            d="M27 56C31 61 49 61 53 56C54 60 51 64 40 64C29 64 26 60 27 56Z"
            fill="#f59e0b"
          />
          <rect x="41" y="59" width="7" height="14" rx="3" fill="#d97706" />
        </g>
      )}

      {/* Ears */}
      <circle cx="21.5" cy="39" r="4" fill={c.skinTone} />
      <circle cx="58.5" cy="39" r="4" fill={c.skinTone} />

      {/* Head */}
      <path
        d="M22 36C22 23 29 17 40 17C51 17 58 23 58 36C58 48.5 50 55 40 55C30 55 22 48.5 22 36Z"
        fill={c.skinTone}
      />

      {/* Blush accents */}
      <ellipse cx="28" cy="43.5" rx="3.4" ry="1.8" fill="#fb7185" opacity="0.45" />
      <ellipse cx="52" cy="43.5" rx="3.4" ry="1.8" fill="#fb7185" opacity="0.45" />

      {/* Facial Expressions (Eyes + Brows + Mouth) */}
      {c.expression === 'COOL' ? (
        <g>
          <rect x="26" y="34.5" width="11.5" height="6.5" rx="2.8" fill="#0f172a" />
          <rect x="42.5" y="34.5" width="11.5" height="6.5" rx="2.8" fill="#0f172a" />
          <line x1="37.5" y1="37.5" x2="42.5" y2="37.5" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="28" y1="36.2" x2="31" y2="39" stroke="#ffffff" strokeWidth="1" opacity="0.5" />
          <line x1="44.5" y1="36.2" x2="47.5" y2="39" stroke="#ffffff" strokeWidth="1" opacity="0.5" />
          <path d="M35 46.5Q40 49.5 46 46" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* Eyes */}
          <circle cx="31.5" cy="37.5" r="3" fill="#0f172a" />
          <circle cx="48.5" cy="37.5" r="3" fill="#0f172a" />
          <circle cx="30.5" cy="36.4" r="1.1" fill="#ffffff" />
          <circle cx="47.5" cy="36.4" r="1.1" fill="#ffffff" />

          {/* Brows */}
          {c.expression === 'CURIOUS' ? (
            <>
              <path d="M27.5 32.5Q31.5 30 35.5 32" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M44.5 33.5Q48.5 32.5 52.5 33" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" />
            </>
          ) : c.expression === 'FOCUSED' ? (
            <>
              <path d="M27.5 32.5L35 33.5" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M52.5 32.5L45 33.5" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M27.5 32.5Q31.5 31 35.5 32.5" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M44.5 32.5Q48.5 31 52.5 32.5" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
            </>
          )}

          {/* Mouth */}
          {c.expression === 'CHEERFUL' ? (
            <path d="M34 45.5C36.2 50 43.8 50 46 45.5Z" fill="#0f172a" />
          ) : c.expression === 'FOCUSED' ? (
            <path d="M35.5 47Q40 48.2 44.5 47" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          ) : c.expression === 'CURIOUS' ? (
            <ellipse cx="40" cy="47.2" rx="2.6" ry="2.2" fill="#0f172a" />
          ) : (
            <path d="M34.5 46Q40 50.5 45.5 46" stroke="#0f172a" strokeWidth="2.1" strokeLinecap="round" />
          )}
        </g>
      )}

      {/* Front Hair Styles (5 distinct original geometric looks) */}
      {c.character === 'NOVA' && (
        <path
          d="M21 35C20 22 28 13 40 13C52 13 60 22 59 35C56 26 51 23 45 25C38 28 29 24 21 35Z"
          fill={c.hairColor}
        />
      )}
      {c.character === 'KAI' && (
        <path
          d="M21 36C19 25 25 14 34 12L38 17L44 10L47 17L55 13C59 20 61 29 59 36C55 27 49 24 44 26L40 21L35 27C29 25 24 28 21 36Z"
          fill={c.hairColor}
        />
      )}
      {c.character === 'ARIA' && (
        <path
          d="M21 35C21 20 29 14 40 14C51 14 59 20 59 35C54 27 48 25 40 27C32 25 26 27 21 35Z"
          fill={c.hairColor}
        />
      )}
      {c.character === 'ORION' && (
        <path
          d="M22 33C21 21 28 15 41 15C52 15 59 21 58 33C54 25 46 21 33 23C27 24 24 28 22 33Z"
          fill={c.hairColor}
        />
      )}
      {c.character === 'ZARA' && (
        <path
          d="M21 35C21 21 29 15 40 15C51 15 59 21 59 35C53 26 46 25 40 29C34 25 27 26 21 35Z"
          fill={c.hairColor}
        />
      )}

      {/* Glasses Accessory (skips overlap if COOL shades are already on) */}
      {c.accessory === 'GLASSES' && c.expression !== 'COOL' && (
        <g stroke="#1e293b" strokeWidth="1.9">
          <circle cx="31.5" cy="37.5" r="5.6" fill="#ffffff" fillOpacity="0.16" />
          <circle cx="48.5" cy="37.5" r="5.6" fill="#ffffff" fillOpacity="0.16" />
          <line x1="37.1" y1="37.5" x2="42.9" y2="37.5" />
        </g>
      )}

      {/* Headphones Accessory */}
      {c.accessory === 'HEADPHONES' && (
        <g>
          <path
            d="M19 37C19 20 27 12 40 12C53 12 61 20 61 37"
            stroke="#1e293b"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <rect x="16" y="33" width="6.5" height="12" rx="3" fill="#155eef" />
          <rect x="57.5" y="33" width="6.5" height="12" rx="3" fill="#155eef" />
        </g>
      )}

      {/* Baseball Cap Accessory */}
      {c.accessory === 'CAP' && (
        <g>
          <path
            d="M21 27C22 16 30 11 40 11C50 11 58 16 59 27Z"
            fill="#0b4ef6"
          />
          <path
            d="M18 26.5C28 24 52 24 66 28.5C61 30.5 36 28.5 18 26.5Z"
            fill="#0f172a"
          />
          <circle cx="40" cy="18.5" r="2.2" fill="#ffffff" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}
