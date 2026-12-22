export type UserRole = 'USER' | 'ADMIN';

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

export const ROLE_OPTIONS = [
  { value: 'USER', label: 'Standard User' },
  { value: 'ADMIN', label: 'Administrator' },
] as const;

export type OtpChannelType = 'EMAIL' | 'PHONE';

export const OTP_CHANNEL_OPTIONS = [
  { value: 'EMAIL', label: 'Email (Gmail)' },
  { value: 'PHONE', label: 'Mobile No.' },
] as const;

export interface User {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string | null;
  role: UserRole;
  createdAt: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  phoneNumber: string;
  password: string;
  emailOtp: string;
  phoneOtp: string;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RequestRegistrationOtpResponse {
  message: string;
  maskedEmail: string;
  maskedPhone: string;
  expiresInSeconds: number;
  devEmailOtp?: string;
  devPhoneOtp?: string;
}

export interface RequestOtpResponse {
  message: string;
  channel: OtpChannelType;
  maskedTarget: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface AuthResponse {
  user: User;
}

export interface ApiErrorData {
  message?: string | string[];
  statusCode?: number;
}
