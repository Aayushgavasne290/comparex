import { ANIME_AVATARS, AnimeAvatarId, User } from '../../types/auth';

const STORAGE_PREFIX = 'comparex_avatar_';
const DEFAULT_AVATAR_ID: AnimeAvatarId = ANIME_AVATARS[0].id;

interface AnimeCharacterPalette {
  bg: string;
  bgAccent: string;
  hair: string;
  hairDark: string;
  eye: string;
  skin: string;
  outfit: string;
  accessory: string;
  style: 'akira' | 'sakura';
}

const CHARACTER_PALETTES: Record<AnimeAvatarId, AnimeCharacterPalette> = {
  akira: {
    bg: '#dbeafe',
    bgAccent: '#93c5fd',
    hair: '#1e293b',
    hairDark: '#0f172a',
    eye: '#2563eb',
    skin: '#fde2cf',
    outfit: '#0b4ef6',
    accessory: '#38bdf8',
    style: 'akira',
  },
  sakura: {
    bg: '#fce7f3',
    bgAccent: '#f9a8d4',
    hair: '#f472b6',
    hairDark: '#db2777',
    eye: '#ec4899',
    skin: '#fff0e6',
    outfit: '#7c3aed',
    accessory: '#fde047',
    style: 'sakura',
  },
};

function isValidAvatarId(value: string | null): value is AnimeAvatarId {
  return ANIME_AVATARS.some((avatar) => avatar.id === value);
}

export function getUserAvatar(user: Pick<User, 'id' | 'email'>): AnimeAvatarId {
  try {
    const byId = localStorage.getItem(`${STORAGE_PREFIX}${user.id}`);
    if (isValidAvatarId(byId)) return byId;

    const byEmail = localStorage.getItem(
      `${STORAGE_PREFIX}${user.email.toLowerCase()}`,
    );
    if (isValidAvatarId(byEmail)) return byEmail;
  } catch {
    // Ignore storage access failures in restricted environments.
  }
  return DEFAULT_AVATAR_ID;
}

export function saveUserAvatar(
  user: Pick<User, 'id' | 'email'>,
  avatarId: AnimeAvatarId,
): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${user.id}`, avatarId);
    localStorage.setItem(
      `${STORAGE_PREFIX}${user.email.toLowerCase()}`,
      avatarId,
    );
  } catch {
    // Ignore storage access failures in restricted environments.
  }
}

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-7 w-7',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-20 w-20',
};

interface AnimeAvatarProps {
  avatarId: AnimeAvatarId;
  size?: AvatarSize;
  className?: string;
}

/**
 * Renders one of the two anime-style character profile avatars as a crisp SVG.
 */
export function AnimeAvatar({
  avatarId,
  size = 'md',
  className = '',
}: AnimeAvatarProps) {
  const p = CHARACTER_PALETTES[avatarId];
  const label =
    ANIME_AVATARS.find((item) => item.id === avatarId)?.label ?? 'Anime avatar';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${label} profile avatar`}
      className={`shrink-0 rounded-full ${SIZE_CLASSES[size]} ${className}`}
    >
      <circle cx="32" cy="32" r="32" fill={p.bg} />
      <circle cx="48" cy="16" r="10" fill={p.bgAccent} opacity="0.35" />

      {/* Back hair */}
      {p.style === 'sakura' && (
        <>
          <path
            d="M12 27C6 34 6 47 12 56C16 51 18 42 18 32Z"
            fill={p.hairDark}
          />
          <path
            d="M52 27C58 34 58 47 52 56C48 51 46 42 46 32Z"
            fill={p.hairDark}
          />
        </>
      )}
      <circle cx="32" cy="29" r="19.5" fill={p.hairDark} />

      {/* Outfit & neck */}
      <path d="M15 60C18 49 24 45 32 45C40 45 46 49 49 60Z" fill={p.outfit} />
      <path d="M26 46L32 53L38 46Z" fill="#ffffff" opacity="0.9" />
      <rect x="28" y="42" width="8" height="7" rx="3" fill={p.skin} />

      {/* Face */}
      <path
        d="M17 29C17 19 23 14 32 14C41 14 47 19 47 29C47 39.5 40 46 32 46C24 46 17 39.5 17 29Z"
        fill={p.skin}
      />

      {/* Blush */}
      <ellipse cx="22" cy="36" rx="3" ry="1.5" fill="#fda4af" opacity="0.7" />
      <ellipse cx="42" cy="36" rx="3" ry="1.5" fill="#fda4af" opacity="0.7" />

      {/* Expressive anime eyes */}
      <ellipse cx="24.5" cy="30.5" rx="3.4" ry="4.2" fill="#0f172a" />
      <ellipse cx="24.5" cy="31.2" rx="2.6" ry="2.9" fill={p.eye} />
      <circle cx="24.5" cy="31.5" r="1.3" fill="#0f172a" />
      <circle cx="23.4" cy="29.3" r="1.2" fill="#ffffff" />
      <circle cx="25.6" cy="32.7" r="0.6" fill="#ffffff" />

      <ellipse cx="39.5" cy="30.5" rx="3.4" ry="4.2" fill="#0f172a" />
      <ellipse cx="39.5" cy="31.2" rx="2.6" ry="2.9" fill={p.eye} />
      <circle cx="39.5" cy="31.5" r="1.3" fill="#0f172a" />
      <circle cx="38.4" cy="29.3" r="1.2" fill="#ffffff" />
      <circle cx="40.6" cy="32.7" r="0.6" fill="#ffffff" />

      {/* Smile */}
      <path
        d="M28.5 39.2C30.5 41.3 33.5 41.3 35.5 39.2"
        stroke="#9f1239"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Front hair bangs */}
      <path
        d="M13.5 27C13.5 14.5 21.5 8.5 32 8.5C42.5 8.5 50.5 14.5 50.5 27C47.5 21.5 44 20 41 25.5C38.5 20 35.5 18.5 32.5 25C29.5 19 25.5 19 23 25C20 20 16.5 21.5 13.5 27Z"
        fill={p.hair}
      />

      {/* Character-specific hair / accessories */}
      {p.style === 'akira' ? (
        <path
          d="M17 15L13 6L24 11L31 3L36 11L46 5L44 14Z"
          fill={p.hair}
        />
      ) : (
        <>
          <circle cx="15" cy="21" r="3" fill={p.accessory} />
          <circle cx="49" cy="21" r="3" fill={p.accessory} />
        </>
      )}
    </svg>
  );
}
