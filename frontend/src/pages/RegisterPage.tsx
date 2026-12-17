import { FormEvent, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { AuthLayout } from '../components/AuthLayout';
import { Alert } from '../components/ui/Alert';
import { AnimeAvatar, saveUserAvatar } from '../components/ui/AnimeAvatar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { OtpInput } from '../components/ui/OtpInput';
import { PasswordToggle } from '../components/ui/PasswordToggle';
import { useAuth } from '../context/AuthContext';
import {
  ANIME_AVATARS,
  AnimeAvatarId,
  RequestRegistrationOtpResponse,
} from '../types/auth';
import {
  extractApiErrorMessage,
  normalizePhoneInput,
  validateEmail,
  validateName,
  validateOtpCode,
  validatePhoneNumber,
  validateRegisterPassword,
} from '../utils/validation';

interface FieldErrors {
  name?: string;
  email?: string;
  phoneNumber?: string;
  password?: string;
}

type RegisterStep = 'DETAILS' | 'VERIFY_OTPS' | 'SELECT_AVATAR';

export function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<RegisterStep>('DETAILS');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const [otpChallenge, setOtpChallenge] =
    useState<RequestRegistrationOtpResponse | null>(null);
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [emailOtpError, setEmailOtpError] = useState<string | undefined>();
  const [phoneOtpError, setPhoneOtpError] = useState<string | undefined>();
  const [cooldown, setCooldown] = useState(0);

  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<AnimeAvatarId>('akira');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  if (!loading && user && step !== 'SELECT_AVATAR') {
    return <Navigate to="/dashboard" replace />;
  }

  const requestRegistrationOtps = async () => {
    const response = await api.post<RequestRegistrationOtpResponse>(
      '/auth/register/request-otp',
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: normalizePhoneInput(phoneNumber),
        password,
      },
    );
    setOtpChallenge(response.data);
    setCooldown(30);
  };

  const handleRequestOtps = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);

    const nextErrors: FieldErrors = {};
    const nameError = validateName(name);
    const emailError = validateEmail(email);
    const phoneError = validatePhoneNumber(phoneNumber, true);
    const passwordError = validateRegisterPassword(password);

    if (nameError) nextErrors.name = nameError;
    if (emailError) nextErrors.email = emailError;
    if (phoneError) nextErrors.phoneNumber = phoneError;
    if (passwordError) nextErrors.password = passwordError;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await requestRegistrationOtps();
      setEmailOtp('');
      setPhoneOtp('');
      setEmailOtpError(undefined);
      setPhoneOtpError(undefined);
      setStep('VERIFY_OTPS');
    } catch (err) {
      setServerError(
        extractApiErrorMessage(
          err,
          'Unable to send verification OTPs. Please try again.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyAndRegister = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);

    const nextEmailErr = validateOtpCode(emailOtp);
    const nextPhoneErr = validateOtpCode(phoneOtp);
    setEmailOtpError(nextEmailErr ?? undefined);
    setPhoneOtpError(nextPhoneErr ?? undefined);
    if (nextEmailErr || nextPhoneErr) {
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: normalizePhoneInput(phoneNumber),
        password,
        emailOtp: emailOtp.trim(),
        phoneOtp: phoneOtp.trim(),
      });
      setStep('SELECT_AVATAR');
    } catch (err) {
      setServerError(
        extractApiErrorMessage(
          err,
          'Invalid or expired OTP. Please check both codes and try again.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtps = async () => {
    setServerError(null);
    setIsResending(true);
    try {
      await requestRegistrationOtps();
      setEmailOtp('');
      setPhoneOtp('');
      setEmailOtpError(undefined);
      setPhoneOtpError(undefined);
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Unable to resend OTPs. Please try again.'),
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleFinishAvatarSelection = () => {
    if (user) {
      saveUserAvatar(user, selectedAvatar);
    }
    navigate('/dashboard', { replace: true });
  };

  if (step === 'SELECT_AVATAR' && user) {
    return (
      <AuthLayout
        activeTab="register"
        eyebrow="Almost done"
        title="Choose your anime avatar"
        subtitle="Pick your profile photo—you'll see it whenever you sign in."
      >
        <div className="space-y-5">
          <div
            role="radiogroup"
            aria-label="Select your anime profile character"
            className="grid grid-cols-2 gap-4"
          >
            {ANIME_AVATARS.map((avatar) => {
              const isSelected = selectedAvatar === avatar.id;
              return (
                <button
                  key={avatar.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedAvatar(avatar.id)}
                  className={`relative flex flex-col items-center rounded-2xl border-2 bg-white px-4 py-6 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4ef6] ${
                    isSelected
                      ? 'border-[#0b4ef6] bg-blue-50/40 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute right-3 top-3 rounded-full bg-[#0b4ef6] px-2 py-0.5 text-[10px] font-semibold text-white">
                      Selected
                    </span>
                  )}
                  <AnimeAvatar
                    avatarId={avatar.id}
                    size="xl"
                    className="ring-2 ring-white shadow-sm"
                  />
                  <span className="mt-3 text-sm font-bold text-slate-900">
                    {avatar.label}
                  </span>
                  <span className="mt-0.5 text-xs text-slate-500">
                    {avatar.tagline}
                  </span>
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="brand"
            fullWidth
            onClick={handleFinishAvatarSelection}
            className="rounded-xl py-3"
          >
            Continue to Dashboard
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (step === 'VERIFY_OTPS' && otpChallenge) {
    return (
      <AuthLayout
        activeTab="register"
        eyebrow="Step 2 of 2"
        title="Verify email & mobile"
        subtitle={`Enter the 6-digit OTPs sent to ${otpChallenge.maskedEmail} and ${otpChallenge.maskedPhone}.`}
      >
        <form onSubmit={handleVerifyAndRegister} noValidate className="space-y-4">
          <Alert variant="success">{otpChallenge.message}</Alert>

          {(otpChallenge.devEmailOtp || otpChallenge.devPhoneOtp) && (
            <Alert variant="info">
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-slate-800">
                  Dev Mode OTPs (expires in 5 min):
                </p>
                {otpChallenge.devEmailOtp && (
                  <p>
                    Email OTP:{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-[#0b4ef6]">
                      {otpChallenge.devEmailOtp}
                    </code>
                  </p>
                )}
                {otpChallenge.devPhoneOtp && (
                  <p>
                    Mobile OTP:{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-[#0b4ef6]">
                      {otpChallenge.devPhoneOtp}
                    </code>
                  </p>
                )}
              </div>
            </Alert>
          )}

          {serverError && <Alert variant="error">{serverError}</Alert>}

          <OtpInput
            label={`Email OTP (${otpChallenge.maskedEmail})`}
            value={emailOtp}
            error={emailOtpError}
            disabled={isSubmitting}
            onChange={(val) => {
              setEmailOtp(val);
              if (emailOtpError) setEmailOtpError(undefined);
            }}
          />

          <OtpInput
            label={`Mobile OTP (${otpChallenge.maskedPhone})`}
            value={phoneOtp}
            error={phoneOtpError}
            disabled={isSubmitting}
            onChange={(val) => {
              setPhoneOtp(val);
              if (phoneOtpError) setPhoneOtpError(undefined);
            }}
          />

          <Button
            type="submit"
            variant="brand"
            fullWidth
            loading={isSubmitting}
            loadingText="Verifying & creating account..."
            className="rounded-xl py-3"
          >
            Verify & Create Account
          </Button>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <button
              type="button"
              onClick={() => {
                setServerError(null);
                setStep('DETAILS');
              }}
              className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
            >
              Edit registration details
            </button>

            <button
              type="button"
              disabled={cooldown > 0 || isResending}
              onClick={handleResendOtps}
              className="font-semibold text-[#0b4ef6] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
            >
              {isResending
                ? 'Resending...'
                : cooldown > 0
                  ? `Resend OTPs in ${cooldown}s`
                  : 'Resend OTPs'}
            </button>
          </div>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      activeTab="register"
      eyebrow="Get started"
      title="Create your account"
      subtitle="Join CompareX to compare fixed deposits, loans, and cards."
    >
      <form onSubmit={handleRequestOtps} noValidate className="space-y-4">
        {serverError && <Alert variant="error">{serverError}</Alert>}

        <Input
          id="register-name"
          label="Full name"
          type="text"
          autoComplete="name"
          accent="blue"
          maxLength={60}
          value={name}
          error={fieldErrors.name}
          placeholder="Aarav Sharma"
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
        />

        <Input
          id="register-email"
          label="Email address (Gmail)"
          type="email"
          autoComplete="email"
          accent="blue"
          value={email}
          error={fieldErrors.email}
          placeholder="you@gmail.com"
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
        />

        <Input
          id="register-phone"
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          accent="blue"
          value={phoneNumber}
          error={fieldErrors.phoneNumber}
          placeholder="+91 98765 43210"
          onChange={(e) => {
            setPhoneNumber(e.target.value);
            if (fieldErrors.phoneNumber) {
              setFieldErrors((prev) => ({ ...prev, phoneNumber: undefined }));
            }
          }}
        />

        <Input
          id="register-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          accent="blue"
          maxLength={64}
          value={password}
          error={fieldErrors.password}
          hint="Use 8–64 characters with at least one letter and one number."
          placeholder="8–64 chars, letters & numbers"
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          rightElement={
            <PasswordToggle
              visible={showPassword}
              onToggle={() => setShowPassword((prev) => !prev)}
            />
          }
        />

        <Button
          type="submit"
          variant="brand"
          fullWidth
          loading={isSubmitting}
          loadingText="Sending OTPs..."
          className="mt-2 rounded-xl py-3"
        >
          Send Verification OTPs
        </Button>
      </form>
    </AuthLayout>
  );
}
