import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { ConfirmationResult } from 'firebase/auth';
import api from '../api/axios';
import { updateMyProfile } from '../api/profile';
import { AuthLayout } from '../components/AuthLayout';
import { IdentityBuilder } from '../components/auth/IdentityBuilder';
import { OtpVerifySection } from '../components/auth/OtpStepForms';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { PasswordToggle } from '../components/ui/PasswordToggle';
import { PhoneInput } from '../components/ui/PhoneInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_AVATAR_CONFIG,
  OTP_CHANNEL_OPTIONS,
  OtpChannelType,
  RequestOtpResponse,
  UpdateProfileInput,
} from '../types/auth';
import {
  clearFirebaseRecaptcha,
  confirmFirebasePhoneOtp,
  isFirebasePhoneConfigured,
  sendFirebasePhoneOtp,
} from '../utils/firebasePhoneAuth';
import {
  extractApiErrorMessage,
  normalizePhoneInput,
  validateEmail,
  validateName,
  validatePhoneNumber,
  validateRegisterPassword,
} from '../utils/validation';

interface FieldErrors {
  name?: string;
  email?: string;
  phoneNumber?: string;
  password?: string;
}

type RegisterStep = 'DETAILS' | 'VERIFY_OTP' | 'SELECT_AVATAR';

export function RegisterPage() {
  const { user, loading, register, updateCurrentUser } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<RegisterStep>('DETAILS');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [channel, setChannel] = useState<OtpChannelType>('EMAIL');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const [otpChallenge, setOtpChallenge] = useState<RequestOtpResponse | null>(
    null,
  );
  const [firebaseConfirmation, setFirebaseConfirmation] =
    useState<ConfirmationResult | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!loading && user && step !== 'SELECT_AVATAR') {
    return <Navigate to="/dashboard" replace />;
  }

  const requestRegistrationOtp = async (): Promise<RequestOtpResponse> => {
    const normalizedPhone = normalizePhoneInput(phoneNumber);
    if (channel === 'PHONE' && !isFirebasePhoneConfigured()) {
      throw new Error(
        'Firebase Phone Authentication is not configured in frontend/.env. Add your VITE_FIREBASE_* keys or use Send OTP to Email.',
      );
    }

    const response = await api.post<RequestOtpResponse>(
      '/auth/register/request-otp',
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: normalizedPhone,
        password,
        channel,
      },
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

  const handleRequestOtp = async (event: FormEvent) => {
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
      await requestRegistrationOtp();
      setStep('VERIFY_OTP');
    } catch (err) {
      setServerError(
        extractApiErrorMessage(
          err,
          'Unable to send verification OTP. Please try again.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyAndRegister = async (otp: string) => {
    const normalizedPhone = normalizePhoneInput(phoneNumber);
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
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: normalizedPhone,
        password,
        channel,
        firebaseIdToken,
      });
      setFirebaseConfirmation(null);
      setStep('SELECT_AVATAR');
      return;
    }

    await register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phoneNumber: normalizedPhone,
      password,
      channel,
      otp,
    });
    setStep('SELECT_AVATAR');
  };

  const handleSaveIdentity = async (payload: UpdateProfileInput) => {
    const res = await updateMyProfile(payload);
    updateCurrentUser(res.user);
    navigate('/dashboard', { replace: true });
  };

  const handleUseDefaultIdentity = async () => {
    try {
      const res = await updateMyProfile({
        persona: 'SAVER',
        avatarConfig: DEFAULT_AVATAR_CONFIG,
      });
      updateCurrentUser(res.user);
    } catch {
      // Keep default fallback gracefully if offline.
    }
    navigate('/dashboard', { replace: true });
  };

  if (step === 'SELECT_AVATAR' && user) {
    return (
      <AuthLayout
        activeTab="register"
        eyebrow="Almost done"
        title="Create your CompareX identity"
        subtitle="Pick a financial persona, build your local SVG character, and choose a fun display name."
      >
        <IdentityBuilder
          mode="onboarding"
          fullName={user.name}
          initialPersona={user.persona}
          initialAvatar={user.avatarConfig}
          initialDisplayName={user.displayName}
          onSave={handleSaveIdentity}
          onSkip={handleUseDefaultIdentity}
        />
      </AuthLayout>
    );
  }

  if (step === 'VERIFY_OTP' && otpChallenge) {
    const channelNoun = channel === 'EMAIL' ? 'email' : 'mobile number';
    return (
      <AuthLayout
        activeTab="register"
        eyebrow="Step 2 of 2"
        title={`Verify your ${channelNoun}`}
        subtitle={`Enter the 6-digit OTP sent to ${otpChallenge.maskedTarget ?? 'your chosen contact'}.`}
      >
        <OtpVerifySection
          deliveryMessage={otpChallenge.message}
          otpLabel={`Enter 6-digit OTP (${otpChallenge.maskedTarget ?? channelNoun})`}
          expiresInSeconds={otpChallenge.expiresInSeconds}
          cooldownSeconds={otpChallenge.cooldownSeconds}
          submitLabel="Verify & Create Account"
          loadingText="Verifying & creating account..."
          secondaryActionLabel="Edit registration details"
          onSecondaryAction={() => {
            clearFirebaseRecaptcha();
            setFirebaseConfirmation(null);
            setServerError(null);
            setStep('DETAILS');
          }}
          onVerify={handleVerifyAndRegister}
          onResend={requestRegistrationOtp}
        />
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
      <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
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

        <PhoneInput
          id="register-phone"
          label="Mobile number"
          accent="blue"
          value={phoneNumber}
          error={fieldErrors.phoneNumber}
          hint="Enter 10 digits—+91 is added automatically."
          placeholder="9876543210"
          onValueChange={(nextDigits) => {
            setPhoneNumber(nextDigits);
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

        <SegmentedControl
          label="Verify account via"
          options={OTP_CHANNEL_OPTIONS}
          value={channel}
          onChange={setChannel}
        />

        <Button
          type="submit"
          variant="brand"
          fullWidth
          loading={isSubmitting}
          loadingText="Sending OTP..."
          className="mt-2 rounded-xl py-3"
        >
          Send OTP &amp; Continue
        </Button>
      </form>
    </AuthLayout>
  );
}
