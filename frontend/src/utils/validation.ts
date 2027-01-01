import axios from 'axios';
import { ApiErrorData, OtpChannelType } from '../types/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_E164_PHONE_REGEX = /^\+91[1-9]\d{9}$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;
const OTP_REGEX = /^\d{6}$/;

/**
 * Extracts up to 10 national Indian mobile digits for inputs paired with a permanent +91 prefix.
 */
export function extractIndianPhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('91')) {
    return digits.slice(2, 12);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1, 11);
  }
  return digits.slice(0, 10);
}

/**
 * Always normalizes Indian 10-digit numbers or +91 numbers to E.164 format (+91XXXXXXXXXX).
 */
export function normalizePhoneInput(phone: string): string {
  const cleaned = phone.replace(/[\s()-]/g, '').trim();
  if (!cleaned) {
    return '';
  }
  if (/^\+91\d{10}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^91\d{10}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^0\d{10}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  const digits = extractIndianPhoneDigits(cleaned);
  return digits.length === 10 ? `+91${digits}` : cleaned;
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return 'Name must be at least 2 characters long';
  }
  if (trimmed.length > 60) {
    return 'Name cannot exceed 60 characters';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email is required';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address';
  }
  return null;
}

export function validatePhoneNumber(
  phone: string,
  required = true,
): string | null {
  const normalized = normalizePhoneInput(phone);
  if (!normalized) {
    return required ? 'Mobile number is required' : null;
  }
  if (!INDIAN_E164_PHONE_REGEX.test(normalized)) {
    return 'Enter a valid 10-digit mobile number (with +91)';
  }
  return null;
}

export function validateOtpIdentifier(
  value: string,
  channel: OtpChannelType,
): string | null {
  return channel === 'EMAIL'
    ? validateEmail(value)
    : validatePhoneNumber(value, true);
}

export function validateOtpCode(otp: string): string | null {
  if (!OTP_REGEX.test(otp.trim())) {
    return 'Please enter the 6-digit OTP';
  }
  return null;
}

export function validateLoginPassword(password: string): string | null {
  if (!password) {
    return 'Password is required';
  }
  return null;
}

export function validateRegisterPassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (password.length > 64) {
    return 'Password cannot exceed 64 characters';
  }
  if (!PASSWORD_COMPLEXITY_REGEX.test(password)) {
    return 'Password must contain at least one letter and one number';
  }
  return null;
}

export function extractApiErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError<ApiErrorData>(err)) {
    if (!err.response) {
      if (err.code === 'ECONNABORTED') {
        return 'Request timed out. The server may be waking up or email delivery is taking too long.';
      }
      return 'Unable to reach the server. Please check if the backend is running.';
    }
    const message = err.response.data?.message;
    if (Array.isArray(message) && message.length > 0) {
      return String(message[0]);
    }
    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

export function formatMemberDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Recently joined';
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
