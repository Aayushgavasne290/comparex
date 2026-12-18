import axios from 'axios';
import { ApiErrorData } from '../types/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[A-Za-z])(?=.*\d).+$/;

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

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function validateFdAmount(raw: string): string | null {
  const value = Number(raw);
  if (!raw.trim() || Number.isNaN(value)) {
    return 'Enter a valid deposit amount';
  }
  if (value < 1000) {
    return 'Deposit amount must be at least ₹1,000';
  }
  if (value > 100000000) {
    return 'Deposit amount cannot exceed ₹10,00,00,000';
  }
  return null;
}

export function validateFdTenure(raw: string): string | null {
  const value = Number(raw);
  if (!raw.trim() || Number.isNaN(value) || !Number.isInteger(value)) {
    return 'Tenure must be a whole number of months';
  }
  if (value < 1 || value > 120) {
    return 'Tenure must be between 1 and 120 months';
  }
  return null;
}

export function validateLoanAmount(raw: string): string | null {
  const value = Number(raw);
  if (!raw.trim() || Number.isNaN(value)) {
    return 'Enter a valid loan amount';
  }
  if (value < 10000) {
    return 'Loan amount must be at least ₹10,000';
  }
  if (value > 100000000) {
    return 'Loan amount cannot exceed ₹10,00,00,000';
  }
  return null;
}

export function validateLoanTenure(raw: string): string | null {
  const value = Number(raw);
  if (!raw.trim() || Number.isNaN(value) || !Number.isInteger(value)) {
    return 'Tenure must be a whole number of months';
  }
  if (value < 1 || value > 360) {
    return 'Tenure must be between 1 and 360 months';
  }
  return null;
}
