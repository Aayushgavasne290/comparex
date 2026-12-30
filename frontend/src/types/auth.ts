export type UserRole = 'USER' | 'ADMIN';

export const PERSONA_IDS = [
  'SAVER',
  'INVESTOR',
  'SPENDER',
  'PLANNER',
  'EXPLORER',
] as const;

export type PersonaId = (typeof PERSONA_IDS)[number];

export interface PersonaOption {
  id: PersonaId;
  label: string;
  tagline: string;
  description: string;
  badgeClass: string;
  recommendedChar: AvatarCharacterId;
}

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
  { hex: '#dbeafe', label: 'Sky Blue' },
  { hex: '#fce7f3', label: 'Rose Pink' },
  { hex: '#dcfce7', label: 'Mint Green' },
  { hex: '#fef3c7', label: 'Warm Amber' },
  { hex: '#e0e7ff', label: 'Indigo Tint' },
  { hex: '#ede9fe', label: 'Soft Violet' },
  { hex: '#cffafe', label: 'Ice Cyan' },
  { hex: '#ffe4e6', label: 'Coral Blush' },
] as const;

export const AVATAR_SKIN_TONES = [
  { hex: '#fde2cf', label: 'Porcelain' },
  { hex: '#f7d0b6', label: 'Light Warm' },
  { hex: '#e8b896', label: 'Wheatish' },
  { hex: '#c68b67', label: 'Tan Almond' },
  { hex: '#8d5524', label: 'Deep Espresso' },
] as const;

export const AVATAR_HAIR_COLORS = [
  { hex: '#0f172a', label: 'Midnight' },
  { hex: '#475569', label: 'Slate Silver' },
  { hex: '#78350f', label: 'Chestnut' },
  { hex: '#b45309', label: 'Copper' },
  { hex: '#1d4ed8', label: 'Cobalt' },
  { hex: '#9333ea', label: 'Plum' },
  { hex: '#db2777', label: 'Magenta' },
  { hex: '#047857', label: 'Emerald' },
] as const;

export const AVATAR_OUTFIT_COLORS = [
  { hex: '#0b4ef6', label: 'Brand Blue' },
  { hex: '#155eef', label: 'Royal Blue' },
  { hex: '#0f172a', label: 'Charcoal' },
  { hex: '#059669', label: 'Teal Green' },
  { hex: '#7c3aed', label: 'Electric Purple' },
  { hex: '#e11d48', label: 'Crimson' },
  { hex: '#d97706', label: 'Ochre' },
  { hex: '#0891b2', label: 'Ocean' },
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

export const PERSONA_OPTIONS: readonly PersonaOption[] = [
  {
    id: 'SAVER',
    label: 'Smart Saver',
    tagline: 'Safety-first compounding',
    description:
      'Loves locked-in FD yields, DICGC safety checks, and watching emergency funds grow steadily.',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    recommendedChar: 'NOVA',
  },
  {
    id: 'INVESTOR',
    label: 'Wealth Builder',
    tagline: 'Real-return optimizer',
    description:
      'Hunts inflation-beating rates, compares every bank slab, and thinks in post-tax returns.',
    badgeClass: 'bg-blue-50 text-[#155eef] border-blue-200',
    recommendedChar: 'ORION',
  },
  {
    id: 'SPENDER',
    label: 'Reward Hunter',
    tagline: 'Cashback & perk pro',
    description:
      'Turns daily food, fuel, shopping, and travel spends into maximum annual card value.',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    recommendedChar: 'ZARA',
  },
  {
    id: 'PLANNER',
    label: 'Master Planner',
    tagline: 'Zero wasted interest',
    description:
      'Maps loan prepayments cleanly, tracks CIBIL readiness, and stays ahead of every EMI.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    recommendedChar: 'ARIA',
  },
  {
    id: 'EXPLORER',
    label: 'Curious Explorer',
    tagline: 'Comparing every angle',
    description:
      'Tests ladders, fee break-evens, and side-by-side bank numbers before picking the winner.',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    recommendedChar: 'KAI',
  },
] as const;

export const ANIME_AVATARS = [
  {
    id: 'akira',
    label: 'Akira',
    tagline: 'Sharp strategist',
  },
  {
    id: 'sakura',
    label: 'Sakura',
    tagline: 'Creative planner',
  },
] as const;

export type AnimeAvatarId = (typeof ANIME_AVATARS)[number]['id'];

export type OtpChannelType = 'EMAIL' | 'PHONE';
export type OtpDeliveryMode = 'EMAIL' | 'FIREBASE';

export const OTP_CHANNEL_OPTIONS = [
  { value: 'EMAIL', label: 'Send OTP to Email' },
  { value: 'PHONE', label: 'Send OTP to Phone' },
] as const;

export interface User {
  id: string;
  name: string;
  displayName?: string | null;
  persona?: PersonaId | null;
  avatarConfig?: AvatarConfig | null;
  email: string;
  phoneNumber?: string | null;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  role: UserRole;
  createdAt: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  phoneNumber: string;
  password: string;
  channel: OtpChannelType;
  otp?: string;
  firebaseIdToken?: string;
  displayName?: string;
  persona?: PersonaId;
  avatarConfig?: AvatarConfig;
}

export interface UpdateProfileInput {
  displayName?: string;
  persona?: PersonaId;
  avatarConfig?: AvatarConfig;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RequestOtpResponse {
  message: string;
  channel: OtpChannelType;
  deliveryMode?: OtpDeliveryMode;
  maskedTarget?: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
}

export interface AuthResponse {
  user: User;
}

export interface ApiErrorData {
  message?: string | string[];
  statusCode?: number;
}
