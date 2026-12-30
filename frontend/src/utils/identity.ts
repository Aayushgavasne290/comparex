import {
  AVATAR_ACCESSORY_IDS,
  AVATAR_BG_COLORS,
  AVATAR_CHARACTER_IDS,
  AVATAR_EXPRESSION_IDS,
  AVATAR_HAIR_COLORS,
  AVATAR_OUTFIT_COLORS,
  AVATAR_SKIN_TONES,
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  PERSONA_OPTIONS,
  PersonaId,
  PersonaOption,
  User,
} from '../types/auth';

export const DISPLAY_NAME_MIN = 3;
export const DISPLAY_NAME_MAX = 24;
const DISPLAY_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ._-]*[A-Za-z0-9]$/;

const BLOCKED_WORDS = [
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

const RESERVED_NAMES = new Set([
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

export function normalizeDisplayName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function validateDisplayNameInput(raw: string): string | null {
  const cleaned = normalizeDisplayName(raw);
  if (cleaned.length < DISPLAY_NAME_MIN || cleaned.length > DISPLAY_NAME_MAX) {
    return `Display name must be ${DISPLAY_NAME_MIN}–${DISPLAY_NAME_MAX} characters long.`;
  }
  if (!DISPLAY_NAME_PATTERN.test(cleaned)) {
    return 'Start and end with a letter or number; use spaces, dots, hyphens, or underscores.';
  }

  const compact = cleaned
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/[^a-z]/g, '');

  if (RESERVED_NAMES.has(compact)) {
    return 'That display name is reserved.';
  }

  const tokens = cleaned
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  for (const word of BLOCKED_WORDS) {
    if (tokens.includes(word) || compact.includes(word)) {
      return 'Please pick a clean, respectful display name.';
    }
  }

  return null;
}

export function getPersonaOption(
  persona?: PersonaId | null,
): PersonaOption | null {
  if (!persona) return null;
  return PERSONA_OPTIONS.find((item) => item.id === persona) ?? null;
}

export function getUserDisplayName(
  user: Pick<User, 'name' | 'displayName'>,
): string {
  const preferred = user.displayName?.trim();
  return preferred || user.name;
}

export function resolveAvatarConfig(
  user?: Pick<User, 'id' | 'email' | 'avatarConfig'> | null,
): AvatarConfig {
  if (user?.avatarConfig && typeof user.avatarConfig === 'object') {
    return {
      character: AVATAR_CHARACTER_IDS.includes(user.avatarConfig.character)
        ? user.avatarConfig.character
        : DEFAULT_AVATAR_CONFIG.character,
      bgColor:
        AVATAR_BG_COLORS.find((c) => c.hex === user.avatarConfig?.bgColor)?.hex ??
        DEFAULT_AVATAR_CONFIG.bgColor,
      skinTone:
        AVATAR_SKIN_TONES.find((c) => c.hex === user.avatarConfig?.skinTone)?.hex ??
        DEFAULT_AVATAR_CONFIG.skinTone,
      hairColor:
        AVATAR_HAIR_COLORS.find((c) => c.hex === user.avatarConfig?.hairColor)?.hex ??
        DEFAULT_AVATAR_CONFIG.hairColor,
      outfitColor:
        AVATAR_OUTFIT_COLORS.find((c) => c.hex === user.avatarConfig?.outfitColor)
          ?.hex ?? DEFAULT_AVATAR_CONFIG.outfitColor,
      expression: AVATAR_EXPRESSION_IDS.includes(user.avatarConfig.expression)
        ? user.avatarConfig.expression
        : DEFAULT_AVATAR_CONFIG.expression,
      accessory: AVATAR_ACCESSORY_IDS.includes(user.avatarConfig.accessory)
        ? user.avatarConfig.accessory
        : DEFAULT_AVATAR_CONFIG.accessory,
    };
  }
  return { ...DEFAULT_AVATAR_CONFIG };
}

function randomPick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function randomizeAvatarConfig(): AvatarConfig {
  return {
    character: randomPick(AVATAR_CHARACTER_IDS),
    bgColor: randomPick(AVATAR_BG_COLORS).hex,
    skinTone: randomPick(AVATAR_SKIN_TONES).hex,
    hairColor: randomPick(AVATAR_HAIR_COLORS).hex,
    outfitColor: randomPick(AVATAR_OUTFIT_COLORS).hex,
    expression: randomPick(AVATAR_EXPRESSION_IDS),
    accessory: randomPick(AVATAR_ACCESSORY_IDS),
  };
}

const PERSONA_NAME_PREFIXES: Record<PersonaId, readonly string[]> = {
  SAVER: [
    'Smart Saver',
    'Steady Saver',
    'Vault Keeper',
    'Safe Nest',
    'Compound Captain',
    'Rupee Shield',
  ],
  INVESTOR: [
    'Wealth Builder',
    'Yield Hunter',
    'Real Return',
    'Rate Strategist',
    'Growth Scout',
    'Smart Capital',
  ],
  SPENDER: [
    'Reward Pro',
    'Perk Hunter',
    'Cashback Ace',
    'Smart Spender',
    'Point Wizard',
    'Lounge Flyer',
  ],
  PLANNER: [
    'EMI Ninja',
    'Budget Boss',
    'Master Planner',
    'Zero Debt',
    'Goal Mapper',
    'Clever Ledger',
  ],
  EXPLORER: [
    'Rate Explorer',
    'Fin Scout',
    'Curious Mind',
    'Deal Finder',
    'Number Whiz',
    'Smart Seeker',
  ],
};

function sanitizeFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? '';
  const cleaned = first.replace(/[^A-Za-z0-9]/g, '');
  if (!cleaned) return 'Friend';
  return cleaned.slice(0, 10);
}

export function generatePersonaNameSuggestions(
  persona: PersonaId,
  fullName: string,
  count = 4,
): string[] {
  const prefixes = PERSONA_NAME_PREFIXES[persona] ?? PERSONA_NAME_PREFIXES.SAVER;
  const first = sanitizeFirstName(fullName);
  const pool = [...prefixes].sort(() => Math.random() - 0.5);
  const suggestions: string[] = [];

  for (const prefix of pool) {
    const withFirst = `${prefix} ${first}`;
    const candidate =
      withFirst.length <= DISPLAY_NAME_MAX
        ? withFirst
        : `${prefix.slice(0, DISPLAY_NAME_MAX - first.length - 1)} ${first}`.trim();
    if (
      candidate.length >= DISPLAY_NAME_MIN &&
      candidate.length <= DISPLAY_NAME_MAX &&
      !suggestions.includes(candidate)
    ) {
      suggestions.push(candidate);
    }
    if (suggestions.length >= count) break;
  }

  return suggestions;
}
