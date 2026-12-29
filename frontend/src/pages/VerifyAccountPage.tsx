import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ConfirmationResult } from 'firebase/auth';
import api from '../api/axios';
import { OtpVerifySection } from '../components/auth/OtpStepForms';
import { Navbar } from '../components/Navbar';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PhoneInput } from '../components/ui/PhoneInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useAuth } from '../context/AuthContext';
import {
  OTP_CHANNEL_OPTIONS,
  OtpChannelType,
  RequestOtpResponse,
  User,
} from '../types/auth';
import {
  clearFirebaseRecaptcha,
  confirmFirebasePhoneOtp,
  isFirebasePhoneConfigured,
  sendFirebasePhoneOtp,
} from '../utils/firebasePhoneAuth';
import {
  extractApiErrorMessage,
  extractIndianPhoneDigits,
  normalizePhoneInput,
  validatePhoneNumber,
} from '../utils/validation';

export function VerifyAccountPage() {
  const { user, updateCurrentUser } = useAuth();

  const [channel, setChannel] = useState<OtpChannelType>(
    user && !user.emailVerified ? 'EMAIL' : 'PHONE',
  );
  const [phoneInput, setPhoneInput] = useState(
    extractIndianPhoneDigits(user?.phoneNumber ?? ''),
  );
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [otpChallenge, setOtpChallenge] = useState<RequestOtpResponse | null>(
    null,
  );
  const [firebaseConfirmation, setFirebaseConfirmation] =
    useState<ConfirmationResult | null>(null);

  if (!user) {
    return null;
  }

  const requestVerificationOtp = async (): Promise<RequestOtpResponse> => {
    const normalizedPhone = normalizePhoneInput(phoneInput);
    if (channel === 'PHONE' && !isFirebasePhoneConfigured()) {
      throw new Error(
        'Firebase Phone Authentication is not configured in frontend/.env. Add your VITE_FIREBASE_* keys or use Send OTP to Email.',
      );
    }

    const payload =
      channel === 'EMAIL'
        ? { channel }
        : { channel, phoneNumber: normalizedPhone };

    const response = await api.post<RequestOtpResponse>(
      '/auth/verify/request-otp',
      payload,
    );

    if (response.data.deliveryMode === 'FIREBASE' || channel === 'PHONE') {
      const confirmation = await sendFirebasePhoneOtp(normalizedPhone);
      setFirebaseConfirmation(confirmation);
      const nextChallenge: RequestOtpResponse = {
        ...response.data,
        message: `A 6-digit SMS OTP has been sent to ${response.data.maskedTarget ?? normalizedPhone} via Firebase.`,
      };
      setOtpChallenge(nextChallenge);
      return nextChallenge;
    }

    setFirebaseConfirmation(null);
    setOtpChallenge(response.data);
    return response.data;
  };

  const handleRequestSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    if (channel === 'PHONE') {
      const err = validatePhoneNumber(phoneInput, true);
      if (err) {
        setPhoneError(err);
        return;
      }
    }

    setIsSending(true);
    try {
      await requestVerificationOtp();
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Unable to send verification OTP.'),
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleConfirmOtp = async (otp: string) => {
    const normalizedPhone = normalizePhoneInput(phoneInput);
    if (channel === 'PHONE') {
      if (!firebaseConfirmation) {
        throw new Error(
          'SMS OTP session expired. Please request a fresh OTP.',
        );
      }
      const firebaseIdToken = await confirmFirebasePhoneOtp(
        firebaseConfirmation,
        otp,
      );
      const response = await api.post<{ user: User; message: string }>(
        '/auth/verify/confirm',
        { channel, phoneNumber: normalizedPhone, firebaseIdToken },
      );
      updateCurrentUser(response.data.user);
      setFirebaseConfirmation(null);
      setOtpChallenge(null);
      setSuccessMessage(response.data.message);
      return;
    }

    const response = await api.post<{ user: User; message: string }>(
      '/auth/verify/confirm',
      { channel, otp },
    );
    updateCurrentUser(response.data.user);
    setOtpChallenge(null);
    setSuccessMessage(response.data.message);
  };

  const selectedAlreadyVerified =
    channel === 'EMAIL'
      ? Boolean(user.emailVerified)
      : Boolean(user.phoneVerified) &&
        normalizePhoneInput(phoneInput) ===
          normalizePhoneInput(user.phoneNumber ?? '');

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <Card className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#155eef]">
                Account Security
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Verify your account
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Confirm your Gmail address or mobile number via a one-time OTP.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back
            </Link>
          </div>

          <dl className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 text-sm">
            <div className="flex items-center justify-between gap-3 py-3">
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900">{user.email}</dd>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  user.emailVerified
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {user.emailVerified ? 'Verified' : 'Unverified'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <div>
                <dt className="text-xs text-slate-500">Mobile number</dt>
                <dd className="font-semibold text-slate-900">
                  {user.phoneNumber
                    ? normalizePhoneInput(user.phoneNumber)
                    : 'Not added yet'}
                </dd>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  user.phoneVerified
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {user.phoneVerified ? 'Verified' : 'Unverified'}
              </span>
            </div>
          </dl>

          <div className="mt-6">
            {successMessage && (
              <div className="mb-4">
                <Alert variant="success">{successMessage}</Alert>
              </div>
            )}

            {otpChallenge ? (
              <OtpVerifySection
                deliveryMessage={otpChallenge.message}
                otpLabel={`Enter 6-digit OTP (${otpChallenge.maskedTarget ?? channel})`}
                expiresInSeconds={otpChallenge.expiresInSeconds}
                cooldownSeconds={otpChallenge.cooldownSeconds}
                submitLabel="Verify OTP"
                loadingText="Verifying..."
                secondaryActionLabel="Choose another method"
                onSecondaryAction={() => {
                  clearFirebaseRecaptcha();
                  setFirebaseConfirmation(null);
                  setOtpChallenge(null);
                  setServerError(null);
                }}
                onVerify={handleConfirmOtp}
                onResend={requestVerificationOtp}
              />
            ) : (
              <form onSubmit={handleRequestSubmit} noValidate className="space-y-4">
                {serverError && <Alert variant="error">{serverError}</Alert>}

                <SegmentedControl
                  label="Choose verification channel"
                  options={OTP_CHANNEL_OPTIONS}
                  value={channel}
                  onChange={(next) => {
                    setChannel(next);
                    setPhoneError(undefined);
                    setServerError(null);
                  }}
                />

                {channel === 'PHONE' && (
                  <PhoneInput
                    id="verify-phone"
                    label="Mobile number"
                    accent="blue"
                    value={phoneInput}
                    error={phoneError}
                    hint="Enter 10 digits—+91 is added automatically."
                    placeholder="9876543210"
                    onValueChange={(nextDigits) => {
                      setPhoneInput(nextDigits);
                      if (phoneError) setPhoneError(undefined);
                    }}
                  />
                )}

                <Button
                  type="submit"
                  variant="brand"
                  fullWidth
                  disabled={selectedAlreadyVerified}
                  loading={isSending}
                  loadingText="Sending OTP..."
                  className="rounded-xl py-3"
                >
                  {selectedAlreadyVerified
                    ? `${channel === 'EMAIL' ? 'Email' : 'Mobile'} Already Verified`
                    : channel === 'EMAIL'
                      ? 'Send OTP to Email'
                      : 'Send OTP to Phone'}
                </Button>
              </form>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}
