import { useEffect, useState } from 'react';

export type AvatarChoice = 'male' | 'female' | 'other';

export interface AvatarOption {
  id: AvatarChoice;
  label: string;
  src: string;
}

export const AVATAR_OPTIONS: readonly AvatarOption[] = [
  { id: 'male', label: 'Male', src: '/images/avatar-male.jpg' },
  { id: 'female', label: 'Female', src: '/images/avatar-female.jpg' },
  { id: 'other', label: 'Other', src: '/images/avatar-other.jpg' },
] as const;

const STORAGE_PREFIX = 'comparex_profile_avatar_';
const AVATAR_EVENT = 'comparex:avatar-changed';
const DEFAULT_AVATAR: AvatarChoice = 'male';

function isAvatarChoice(value: string | null): value is AvatarChoice {
  return AVATAR_OPTIONS.some((option) => option.id === value);
}

export function getUserAvatarChoice(userId: string): AvatarChoice {
  try {
    const stored = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (isAvatarChoice(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access failures in restricted environments.
  }
  return DEFAULT_AVATAR;
}

export function saveUserAvatarChoice(
  userId: string,
  choice: AvatarChoice,
): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userId}`, choice);
  } catch {
    // Ignore storage access failures in restricted environments.
  }

  window.dispatchEvent(
    new CustomEvent<{ userId: string; choice: AvatarChoice }>(AVATAR_EVENT, {
      detail: { userId, choice },
    }),
  );
}

export function useUserAvatar(userId: string | undefined) {
  const [avatarChoice, setAvatarChoice] = useState<AvatarChoice>(() =>
    userId ? getUserAvatarChoice(userId) : DEFAULT_AVATAR,
  );

  useEffect(() => {
    if (!userId) {
      setAvatarChoice(DEFAULT_AVATAR);
      return;
    }
    setAvatarChoice(getUserAvatarChoice(userId));

    const handleAvatarChange = (event: Event) => {
      const customEvent = event as CustomEvent<{
        userId: string;
        choice: AvatarChoice;
      }>;
      if (customEvent.detail?.userId === userId) {
        setAvatarChoice(customEvent.detail.choice);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === `${STORAGE_PREFIX}${userId}` &&
        isAvatarChoice(event.newValue)
      ) {
        setAvatarChoice(event.newValue);
      }
    };

    window.addEventListener(AVATAR_EVENT, handleAvatarChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(AVATAR_EVENT, handleAvatarChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, [userId]);

  const updateAvatarChoice = (choice: AvatarChoice) => {
    if (!userId) return;
    setAvatarChoice(choice);
    saveUserAvatarChoice(userId, choice);
  };

  return { avatarChoice, updateAvatarChoice };
}

type AvatarSize = 'sm' | 'md' | 'lg';
type AvatarShape = 'circle' | 'rounded';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-16 w-16 sm:h-[72px] sm:w-[72px]',
};

interface UserAvatarProps {
  choice: AvatarChoice;
  size?: AvatarSize;
  shape?: AvatarShape;
  className?: string;
}

export function UserAvatar({
  choice,
  size = 'sm',
  shape = 'circle',
  className = '',
}: UserAvatarProps) {
  const option =
    AVATAR_OPTIONS.find((item) => item.id === choice) ?? AVATAR_OPTIONS[0];
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';

  return (
    <img
      src={option.src}
      alt={`${option.label} avatar`}
      className={`shrink-0 object-cover ${radiusClass} ${SIZE_CLASSES[size]} ${className}`}
    />
  );
}
