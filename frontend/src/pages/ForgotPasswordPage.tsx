import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { ConfirmationResult } from 'firebase/auth';
import api from '../api/axios';
import { AuthLayout } from '../components/AuthLayout';
import {
  OtpRequestForm,
  OtpVerifyForm,
} from '../components/auth/OtpStepForms';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { PasswordToggle } from '../components/ui/PasswordToggle';
import { useAuth } from '../context/AuthContext';
import { OtpChannelType, RequestOtpResponse } from '../types/auth';
import {
  clearFirebaseRecaptcha,
  confirmFirebasePhoneOtp,
} from '../utils/firebasePhoneAuth';
import {
  extractApiErrorMessage,
  validateRegisterPassword,
} from '../utils/validation';

type ResetStep = 'REQUEST' | 'VERIFY_OTP' | 'NEW_PASSWORD' | 'DONE';

export function ForgotPasswordPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialEmailParam = (searchParams.get('email') ?? '').trim().toLowerCase();
  const startsFromResetLink =
    Boolean(initialEmailParam) && searchParams.get('step') === 'otp';

  const [step, setStep] = useState<ResetStep>(
    startsFromResetLink ? 'VERIFY_OTP' : 'REQUEST',
  );
  const [channel, setChannel] = useState<OtpChannelType>('EMAIL');
  const [identifier, setIdentifier] = useState(
    startsFromResetLink ? initialEmailParam : '',
  );
  const [otpChallenge, setOtpChallenge] = useState<RequestOtpResponse | null>(
    startsFromResetLink
      ? {
          message: `Enter the 6-digit verification code sent to ${initialEmailParam}.`,
          channel: 'EMAIL',
          deliveryMode: 'EMAIL',
          expiresInSeconds: 300,
          cooldownSeconds: 45,
        }
      : null,
  );
  const [firebaseConfirmation, setFirebaseConfirmation] =
    useState<ConfirmationResult | null>(null);
  const [verifiedOtp, setVerifiedOtp] = useState('');
  const [verifiedFirebaseToken, setVerifiedFirebaseToken] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleVerifyOtp = async (otp: string) => {
    if (channel === 'PHONE') {
      if (!firebaseConfirmation) {
        throw new Error(
          'SMS OTP session expired. Please request a fresh OTP.',
        );
      }
      const idToken = await confirmFirebasePhoneOtp(firebaseConfirmation, otp);
      await api.post('/auth/password/verify-otp', {
        identifier,
        channel,
        firebaseIdToken: idToken,
      });
      setVerifiedFirebaseToken(idToken);
      setFirebaseConfirmation(null);
      setStep('NEW_PASSWORD');
      return;
    }

    await api.post('/auth/password/verify-otp', { identifier, channel, otp });
    setVerifiedOtp(otp);
    setStep('NEW_PASSWORD');
  };

  const handleResetPassword = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);

    const nextPassErr = validateRegisterPassword(newPassword);
    const nextConfirmErr =
      newPassword !== confirmPassword ? 'Passwords do not match' : undefined;

    setPasswordError(nextPassErr ?? undefined);
    setConfirmError(nextConfirmErr);
    if (nextPassErr || nextConfirmErr) {
      return;
    }

    setIsResetting(true);
    try {
      await api.post('/auth/password/reset', {
        identifier,
        channel,
        ...(channel === 'PHONE'
          ? { firebaseIdToken: verifiedFirebaseToken }
          : { otp: verifiedOtp }),
        newPassword,
      });
      setStep('DONE');
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Unable to reset password. Please try again.'),
      );
    } finally {
      setIsResetting(false);
    }
  };

  const headerMeta: Record<ResetStep, { title: string; subtitle: string }> = {
    REQUEST: {
      title: 'Forgot your password?',
      subtitle:
        'Enter your registered email or mobile number to generate a reset OTP.',
    },
    VERIFY_OTP: {
      title: 'Enter verification OTP',
      subtitle: `Check your ${channel === 'EMAIL' ? 'email inbox' : 'SMS messages'} for the 6-digit verification code.`,
    },
    NEW_PASSWORD: {
      title: 'Set a new password',
      subtitle: 'Choose a strong password for your CompareX account.',
    },
    DONE: {
      title: 'Password updated',
      subtitle: 'Your password has been reset successfully.',
    },
  };

  return (
    <AuthLayout
      activeTab="login"
      eyebrow="Account Recovery"
      title={headerMeta[step].title}
      subtitle={headerMeta[step].subtitle}
    >
      {step === 'REQUEST' && (
        <OtpRequestForm
          submitLabel="Send Reset OTP"
          loadingText="Sending OTP..."
          onSent={(result, normalized, chosenChannel, confirmation) => {
            setChannel(chosenChannel);
            setIdentifier(normalized);
            setOtpChallenge(result);
            setFirebaseConfirmation(confirmation ?? null);
            setStep('VERIFY_OTP');
          }}
        />
      )}

      {step === 'VERIFY_OTP' && otpChallenge && (
        <OtpVerifyForm
          identifier={identifier}
          channel={channel}
          otpResponse={otpChallenge}
          submitLabel="Verify OTP"
          loadingText="Verifying OTP..."
          onResent={setOtpChallenge}
          onFirebaseConfirmationChange={setFirebaseConfirmation}
          onChangeTarget={() => {
            clearFirebaseRecaptcha();
            setFirebaseConfirmation(null);
            setOtpChallenge(null);
            setStep('REQUEST');
          }}
          onVerify={handleVerifyOtp}
        />
      )}

      {step === 'NEW_PASSWORD' && (
        <form onSubmit={handleResetPassword} noValidate className="space-y-4">
          {serverError && <Alert variant="error">{serverError}</Alert>}

          <Input
            id="reset-new-password"
            label="New password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            accent="blue"
            maxLength={64}
            value={newPassword}
            error={passwordError}
            hint="Use 8–64 characters with at least one letter and one number."
            placeholder="Enter new password"
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (passwordError) setPasswordError(undefined);
            }}
            rightElement={
              <PasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword((prev) => !prev)}
              />
            }
          />

          <Input
            id="reset-confirm-password"
            label="Confirm new password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            accent="blue"
            maxLength={64}
            value={confirmPassword}
            error={confirmError}
            placeholder="Re-enter new password"
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (confirmError) setConfirmError(undefined);
            }}
          />

          <Button
            type="submit"
            variant="brand"
            fullWidth
            loading={isResetting}
            loadingText="Updating password..."
            className="rounded-xl py-3"
          >
            Reset Password
          </Button>
        </form>
      )}

      {step === 'DONE' && (
        <div className="space-y-4">
          <Alert variant="success">
            Your password has been updated. You can now sign in with your new
            password.
          </Alert>
          <Button
            type="button"
            variant="brand"
            fullWidth
            onClick={() => navigate('/login', { replace: true })}
            className="rounded-xl py-3"
          >
            Go to Sign In
          </Button>
        </div>
      )}

      {step !== 'DONE' && (
        <div className="mt-6 text-center text-sm text-slate-600">
          Remembered your password?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#0b4ef6] hover:underline"
          >
            Back to Sign In
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
