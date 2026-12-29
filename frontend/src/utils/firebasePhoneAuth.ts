import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  ConfirmationResult,
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth';

const FIREBASE_APP_NAME = 'comparex-web-auth';
const RECAPTCHA_CONTAINER_ID = 'comparex-firebase-recaptcha';

let activeVerifier: RecaptchaVerifier | null = null;

function readFirebaseWebConfig() {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
    messagingSenderId:
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
    appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
  };
}

export function isFirebasePhoneConfigured(): boolean {
  const cfg = readFirebaseWebConfig();
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

function getFirebaseAuthInstance(): Auth {
  if (!isFirebasePhoneConfigured()) {
    throw new Error(
      'Firebase Phone Authentication is not configured in frontend/.env. Add VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, and VITE_FIREBASE_APP_ID from Firebase Console.',
    );
  }

  let app: FirebaseApp;
  if (getApps().some((item) => item.name === FIREBASE_APP_NAME)) {
    app = getApp(FIREBASE_APP_NAME);
  } else {
    app = initializeApp(readFirebaseWebConfig(), FIREBASE_APP_NAME);
  }

  return getAuth(app);
}

function ensureRecaptchaContainer(): HTMLElement {
  let container = document.getElementById(RECAPTCHA_CONTAINER_ID);
  if (!container) {
    container = document.createElement('div');
    container.id = RECAPTCHA_CONTAINER_ID;
    container.style.position = 'fixed';
    container.style.bottom = '0';
    container.style.right = '0';
    container.style.zIndex = '50';
    document.body.appendChild(container);
  }
  return container;
}

export function clearFirebaseRecaptcha(): void {
  if (activeVerifier) {
    try {
      activeVerifier.clear();
    } catch {
      // Ignore cleanup errors if DOM element was already detached.
    }
    activeVerifier = null;
  }

  const existing = document.getElementById(RECAPTCHA_CONTAINER_ID);
  if (existing) {
    existing.innerHTML = '';
  }
}

function mapFirebaseAuthError(error: unknown, fallback: string): Error {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  const errorMap: Record<string, string> = {
    'auth/invalid-phone-number':
      'Enter a valid mobile number in E.164 format (e.g. +919876543210).',
    'auth/too-many-requests':
      'Too many SMS OTP attempts from this device or number. Please wait a while and try again.',
    'auth/operation-not-allowed':
      'Phone Sign-In is disabled in Firebase Console. Enable Phone under Authentication -> Sign-in method.',
    'auth/unauthorized-domain':
      'This domain is not authorized in Firebase Console. Add localhost under Authentication -> Settings -> Authorized domains.',
    'auth/captcha-check-failed':
      'reCAPTCHA verification failed. Please refresh the page and try again.',
    'auth/invalid-app-credential':
      'Firebase app verification failed. Check your VITE_FIREBASE_* keys and Authorized Domains in Firebase Console.',
    'auth/quota-exceeded':
      'Daily SMS quota exceeded on this Firebase project.',
    'auth/billing-not-enabled':
      'Firebase requires a Blaze (pay-as-you-go) billing plan to send real SMS messages. Use a test phone number in Firebase Console (free) or enable Blaze billing for live SMS.',
    'auth/app-not-authorized':
      'This app is not authorized to use Firebase Authentication. Verify your VITE_FIREBASE_* keys and Authorized domains in Firebase Console.',
    'auth/network-request-failed':
      'Network error while contacting Google Firebase. Check your internet connection and try again.',
    'auth/internal-error':
      'Firebase Phone Authentication failed. Verify Phone Sign-In and reCAPTCHA/billing settings in Firebase Console.',
    'auth/invalid-verification-code':
      'Invalid 6-digit SMS OTP. Please check the code and try again.',
    'auth/code-expired':
      'This SMS OTP has expired. Click Resend OTP to receive a new code.',
    'auth/session-expired':
      'Your SMS verification session expired. Click Resend OTP to continue.',
  };

  if (code && errorMap[code]) {
    return new Error(errorMap[code]);
  }

  if (error instanceof Error && error.message) {
    return error;
  }

  return new Error(fallback);
}

/**
 * Sends a 6-digit SMS OTP using Firebase Authentication invisible reCAPTCHA.
 */
export async function sendFirebasePhoneOtp(
  e164PhoneNumber: string,
): Promise<ConfirmationResult> {
  const auth = getFirebaseAuthInstance();
  clearFirebaseRecaptcha();

  try {
    const container = ensureRecaptchaContainer();
    activeVerifier = new RecaptchaVerifier(auth, container, {
      size: 'invisible',
    });
    const confirmation = await signInWithPhoneNumber(
      auth,
      e164PhoneNumber,
      activeVerifier,
    );
    return confirmation;
  } catch (error) {
    clearFirebaseRecaptcha();
    throw mapFirebaseAuthError(
      error,
      'Unable to send SMS OTP via Firebase. Please check your Firebase Phone Auth setup.',
    );
  }
}

/**
 * Confirms the 6-digit SMS OTP with Firebase and returns a short-lived Firebase ID token
 * for backend verification, then clears the temporary Firebase browser session.
 */
export async function confirmFirebasePhoneOtp(
  confirmation: ConfirmationResult,
  otpCode: string,
): Promise<string> {
  try {
    const credential = await confirmation.confirm(otpCode.trim());
    const idToken = await credential.user.getIdToken(true);
    try {
      await signOut(getFirebaseAuthInstance());
    } catch {
      // Best-effort cleanup so Firebase web auth state stays stateless relative to CompareX sessions.
    }
    clearFirebaseRecaptcha();
    return idToken;
  } catch (error) {
    throw mapFirebaseAuthError(
      error,
      'Invalid or expired SMS OTP. Please try again.',
    );
  }
}
