export const PERSONA_IDS = [
  'SAVER',
  'INVESTOR',
  'SPENDER',
  'PLANNER',
  'EXPLORER',
] as const;

export type PersonaId = (typeof PERSONA_IDS)[number];

export const AVATAR_CHARACTER_IDS = [
  'NOVA',
  'KAI',
  'ARIA',
  'ORION',
  'ZARA',
] as const;

export type AvatarCharacterId = (typeof AVATAR_CHARACTER_IDS)[number];

export const AVATAR_EXPRESSION_IDS = [
  'SMILE',
  'COOL',
  'FOCUSED',
  'CHEERFUL',
  'CURIOUS',
] as const;

export type AvatarExpressionId = (typeof AVATAR_EXPRESSION_IDS)[number];

export const AVATAR_ACCESSORY_IDS = [
  'NONE',
  'GLASSES',
  'CAP',
  'HEADPHONES',
  'SCARF',
] as const;

export type AvatarAccessoryId = (typeof AVATAR_ACCESSORY_IDS)[number];

export const AVATAR_BG_COLORS = [
  '#dbeafe',
  '#fce7f3',
  '#dcfce7',
  '#fef3c7',
  '#e0e7ff',
  '#ede9fe',
  '#cffafe',
  '#ffe4e6',
] as const;

export const AVATAR_SKIN_TONES = [
  '#fde2cf',
  '#f7d0b6',
  '#e8b896',
  '#c68b67',
  '#8d5524',
] as const;

export const AVATAR_HAIR_COLORS = [
  '#0f172a',
  '#475569',
  '#78350f',
  '#b45309',
  '#1d4ed8',
  '#9333ea',
  '#db2777',
  '#047857',
] as const;

export const AVATAR_OUTFIT_COLORS = [
  '#0b4ef6',
  '#155eef',
  '#0f172a',
  '#059669',
  '#7c3aed',
  '#e11d48',
  '#d97706',
  '#0891b2',
] as const;

export interface AvatarConfig {
  character: AvatarCharacterId;
  bgColor: string;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  expression: AvatarExpressionId;
  accessory: AvatarAccessoryId;
}

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  character: 'NOVA',
  bgColor: '#dbeafe',
  skinTone: '#fde2cf',
  hairColor: '#0f172a',
  outfitColor: '#155eef',
  expression: 'SMILE',
  accessory: 'NONE',
};

const BLOCKED_DISPLAY_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'dick',
  'cock',
  'pussy',
  'slut',
  'whore',
  'cunt',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'rape',
  'nazi',
  'hitler',
  'porn',
  'sex',
  'boobs',
  'chutiya',
  'madarchod',
  'bhenchod',
  'behenchod',
  'harami',
  'kamina',
  'gaand',
  'randi',
  'bhosdike',
  'chut',
  'loda',
  'lauda',
];

const RESERVED_DISPLAY_NAMES = new Set([
  'admin',
  'administrator',
  'comparex',
  'comparexadmin',
  'support',
  'helpdesk',
  'moderator',
  'staff',
  'system',
  'root',
]);

export const DISPLAY_NAME_MIN_LENGTH = 3;
export const DISPLAY_NAME_MAX_LENGTH = 24;
const DISPLAY_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ._-]*[A-Za-z0-9]$/;

export interface DisplayNameCheckResult {
  valid: boolean;
  normalized: string;
  reason?: string;
}

export function normalizeDisplayName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function validateDisplayName(raw: string): DisplayNameCheckResult {
  const normalized = normalizeDisplayName(raw);
  if (
    normalized.length < DISPLAY_NAME_MIN_LENGTH ||
    normalized.length > DISPLAY_NAME_MAX_LENGTH
  ) {
    return {
      valid: false,
      normalized,
      reason: `Display name must be ${DISPLAY_NAME_MIN_LENGTH}–${DISPLAY_NAME_MAX_LENGTH} characters long.`,
    };
  }

  if (!DISPLAY_NAME_PATTERN.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason:
        'Use letters, numbers, spaces, dots, hyphens, or underscores, starting and ending with a letter or number.',
    };
  }

  const compactAlpha = normalized
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/[^a-z]/g, '');

  if (RESERVED_DISPLAY_NAMES.has(compactAlpha)) {
    return {
      valid: false,
      normalized,
      reason: 'That display name is reserved.',
    };
  }

  const tokens = normalized
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  for (const blocked of BLOCKED_DISPLAY_WORDS) {
    if (tokens.includes(blocked) || compactAlpha.includes(blocked)) {
      return {
        valid: false,
        normalized,
        reason: 'Please choose an appropriate display name without offensive words.',
      };
    }
  }

  return { valid: true, normalized };
}

function pickFromAllowlist<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  const match = allowed.find(
    (entry) => entry.toLowerCase() === trimmed.toLowerCase(),
  );
  return match ?? fallback;
}

export function sanitizeAvatarConfig(
  raw: Partial<AvatarConfig> | null | undefined,
): AvatarConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AVATAR_CONFIG };
  }
  return {
    character: pickFromAllowlist(
      raw.character,
      AVATAR_CHARACTER_IDS,
      DEFAULT_AVATAR_CONFIG.character,
    ),
    bgColor: pickFromAllowlist(
      raw.bgColor,
      AVATAR_BG_COLORS,
      DEFAULT_AVATAR_CONFIG.bgColor,
    ),
    skinTone: pickFromAllowlist(
      raw.skinTone,
      AVATAR_SKIN_TONES,
      DEFAULT_AVATAR_CONFIG.skinTone,
    ),
    hairColor: pickFromAllowlist(
      raw.hairColor,
      AVATAR_HAIR_COLORS,
      DEFAULT_AVATAR_CONFIG.hairColor,
    ),
    outfitColor: pickFromAllowlist(
      raw.outfitColor,
      AVATAR_OUTFIT_COLORS,
      DEFAULT_AVATAR_CONFIG.outfitColor,
    ),
    expression: pickFromAllowlist(
      raw.expression,
      AVATAR_EXPRESSION_IDS,
      DEFAULT_AVATAR_CONFIG.expression,
    ),
    accessory: pickFromAllowlist(
      raw.accessory,
      AVATAR_ACCESSORY_IDS,
      DEFAULT_AVATAR_CONFIG.accessory,
    ),
  };
}
