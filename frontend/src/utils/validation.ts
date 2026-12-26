import axios from 'axios';
import { ApiErrorData, OtpChannelType } from '../types/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_PHONE_REGEX = /^\+[1-9]\d{9,14}$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;
const OTP_REGEX = /^\d{6}$/;

export function normalizePhoneInput(phone: string): string {
  return phone.replace(/[\s()-]/g, '').trim();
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
  const cleaned = normalizePhoneInput(phone);
  if (!cleaned) {
    return required ? 'Mobile number is required' : null;
  }
  if (!E164_PHONE_REGEX.test(cleaned)) {
    return 'Enter mobile number in E.164 format (e.g. +919876543210)';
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
