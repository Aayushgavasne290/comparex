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

export type OtpChannelType = 'EMAIL' | 'PHONE';
export type OtpDeliveryMode = 'EMAIL' | 'FIREBASE';

export const OTP_CHANNEL_OPTIONS = [
  { value: 'EMAIL', label: 'Send OTP to Email' },
  { value: 'PHONE', label: 'Send OTP to Phone' },
] as const;

export interface User {
  id: string;
  name: string;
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
