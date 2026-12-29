import { FormEvent, useEffect, useState } from 'react';
import type { ConfirmationResult } from 'firebase/auth';
import api from '../../api/axios';
import {
  OTP_CHANNEL_OPTIONS,
  OtpChannelType,
  RequestOtpResponse,
} from '../../types/auth';
import {
  isFirebasePhoneConfigured,
  sendFirebasePhoneOtp,
} from '../../utils/firebasePhoneAuth';
import {
  extractApiErrorMessage,
  normalizePhoneInput,
  validateOtpCode,
  validateOtpIdentifier,
} from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { OtpInput } from '../ui/OtpInput';
import { PhoneInput } from '../ui/PhoneInput';
import { SegmentedControl } from '../ui/SegmentedControl';

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface OtpRequestFormProps {
  submitLabel: string;
  loadingText: string;
  onSent: (
    result: RequestOtpResponse,
    normalizedIdentifier: string,
    channel: OtpChannelType,
    firebaseConfirmation?: ConfirmationResult | null,
  ) => void;
}

/**
 * Step-1 form to request a password reset OTP via Email (Gmail) or Phone (SMS).
 */
export function OtpRequestForm({
  submitLabel,
  loadingText,
  onSent,
}: OtpRequestFormProps) {
  const [channel, setChannel] = useState<OtpChannelType>('EMAIL');
  const [identifier, setIdentifier] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChannelChange = (nextChannel: OtpChannelType) => {
    setChannel(nextChannel);
    setIdentifier('');
    setFieldError(undefined);
    setServerError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);

    const validationError = validateOtpIdentifier(identifier, channel);
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    const normalized =
      channel === 'EMAIL'
        ? identifier.trim().toLowerCase()
        : normalizePhoneInput(identifier);

    if (channel === 'PHONE' && !isFirebasePhoneConfigured()) {
      setServerError(
        'Firebase Phone Authentication is not configured in frontend/.env. Add your VITE_FIREBASE_* keys or use Send OTP to Email.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post<RequestOtpResponse>(
        '/auth/password/request-otp',
        { identifier: normalized, channel },
      );

      if (response.data.deliveryMode === 'FIREBASE' || channel === 'PHONE') {
        const confirmation = await sendFirebasePhoneOtp(normalized);
        onSent(
          {
            ...response.data,
            message:
              'A 6-digit SMS OTP has been sent via Firebase. It expires in 5 minutes.',
          },
          normalized,
          channel,
          confirmation,
        );
      } else {
        onSent(response.data, normalized, channel, null);
      }
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Unable to send OTP. Please try again.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <SegmentedControl
        label="OTP delivery method"
        options={OTP_CHANNEL_OPTIONS}
        value={channel}
        onChange={handleChannelChange}
      />

      {channel === 'EMAIL' ? (
        <Input
          id="reset-otp-identifier"
          label="Registered email address (Gmail)"
          type="email"
          autoComplete="email"
          accent="blue"
          value={identifier}
          error={fieldError}
          placeholder="you@gmail.com"
          onChange={(e) => {
            setIdentifier(e.target.value);
            if (fieldError) setFieldError(undefined);
          }}
        />
      ) : (
        <PhoneInput
          id="reset-otp-identifier"
          label="Registered mobile number"
          accent="blue"
          value={identifier}
          error={fieldError}
          hint="Enter your 10-digit mobile number (+91 is fixed)."
          placeholder="9876543210"
          onValueChange={(nextDigits) => {
            setIdentifier(nextDigits);
            if (fieldError) setFieldError(undefined);
          }}
        />
      )}

      <Button
        type="submit"
        variant="brand"
        fullWidth
        loading={isSubmitting}
        loadingText={loadingText}
        className="rounded-xl py-3"
      >
        {submitLabel}
      </Button>
    </form>
  );
}

interface OtpVerifySectionProps {
  deliveryMessage: string;
  otpLabel?: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  submitLabel: string;
  loadingText: string;
  secondaryActionLabel: string;
  onSecondaryAction: () => void;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<RequestOtpResponse>;
  onResent?: (nextResponse: RequestOtpResponse) => void;
}

/**
 * Reusable 6-digit OTP verification form with expiry countdown,
 * resend cooldown button, clear errors, and loading states.
 */
export function OtpVerifySection({
  deliveryMessage,
  otpLabel = 'Enter 6-digit OTP',
  expiresInSeconds,
  cooldownSeconds,
  submitLabel,
  loadingText,
  secondaryActionLabel,
  onSecondaryAction,
  onVerify,
  onResend,
  onResent,
}: OtpVerifySectionProps) {
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [expiryLeft, setExpiryLeft] = useState(expiresInSeconds);
  const [cooldownLeft, setCooldownLeft] = useState(cooldownSeconds);

  useEffect(() => {
    setExpiryLeft(expiresInSeconds);
  }, [expiresInSeconds]);

  useEffect(() => {
    setCooldownLeft(cooldownSeconds);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (expiryLeft <= 0) return;
    const timer = window.setTimeout(
      () => setExpiryLeft((prev) => Math.max(0, prev - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [expiryLeft]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setTimeout(
      () => setCooldownLeft((prev) => Math.max(0, prev - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldownLeft]);

  const isExpired = expiryLeft <= 0;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);

    if (isExpired) {
      setServerError('OTP has expired. Please click Resend OTP for a new code.');
      return;
    }

    const validationError = validateOtpCode(otp);
    if (validationError) {
      setOtpError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await onVerify(otp.trim());
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Invalid or expired OTP. Please try again.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendClick = async () => {
    setServerError(null);
    setIsResending(true);
    try {
      const next = await onResend();
      setOtp('');
      setOtpError(undefined);
      setExpiryLeft(next.expiresInSeconds);
      setCooldownLeft(next.cooldownSeconds);
      onResent?.(next);
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Unable to resend OTP. Please try again.'),
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Alert variant="success">{deliveryMessage}</Alert>

      <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-xs">
        <span className="font-medium text-slate-600">OTP validity</span>
        {isExpired ? (
          <span className="font-semibold text-rose-600">
            Expired — resend a new OTP
          </span>
        ) : (
          <span className="font-bold tabular-nums text-slate-900">
            Expires in {formatCountdown(expiryLeft)}
          </span>
        )}
      </div>

      {serverError && <Alert variant="error">{serverError}</Alert>}

      <OtpInput
        label={otpLabel}
        value={otp}
        error={otpError}
        disabled={isSubmitting || isResending}
        onChange={(nextOtp) => {
          setOtp(nextOtp);
          if (otpError) setOtpError(undefined);
        }}
      />

      <Button
        type="submit"
        variant="brand"
        fullWidth
        disabled={isExpired || isResending}
        loading={isSubmitting}
        loadingText={loadingText}
        className="rounded-xl py-3"
      >
        {submitLabel}
      </Button>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <button
          type="button"
          onClick={onSecondaryAction}
          className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
        >
          {secondaryActionLabel}
        </button>

        <button
          type="button"
          disabled={cooldownLeft > 0 || isResending || isSubmitting}
          onClick={handleResendClick}
          className="font-semibold text-[#0b4ef6] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
        >
          {isResending
            ? 'Resending...'
            : cooldownLeft > 0
              ? `Resend OTP in ${cooldownLeft}s`
              : 'Resend OTP'}
        </button>
      </div>
    </form>
  );
}

interface OtpVerifyFormProps {
  identifier: string;
  channel: OtpChannelType;
  otpResponse: RequestOtpResponse;
  submitLabel: string;
  loadingText: string;
  onResent: (nextResponse: RequestOtpResponse) => void;
  onFirebaseConfirmationChange?: (nextConfirmation: ConfirmationResult | null) => void;
  onChangeTarget: () => void;
  onVerify: (otp: string) => Promise<void>;
}

/**
 * Step-2 password reset verification form wrapping OtpVerifySection.
 */
export function OtpVerifyForm({
  identifier,
  channel,
  otpResponse,
  submitLabel,
  loadingText,
  onResent,
  onFirebaseConfirmationChange,
  onChangeTarget,
  onVerify,
}: OtpVerifyFormProps) {
  return (
    <OtpVerifySection
      deliveryMessage={otpResponse.message}
      otpLabel="Enter 6-digit reset OTP"
      expiresInSeconds={otpResponse.expiresInSeconds}
      cooldownSeconds={otpResponse.cooldownSeconds}
      submitLabel={submitLabel}
      loadingText={loadingText}
      secondaryActionLabel="Change email / phone"
      onSecondaryAction={onChangeTarget}
      onVerify={onVerify}
      onResent={onResent}
      onResend={async () => {
        if (channel === 'PHONE' && !isFirebasePhoneConfigured()) {
          throw new Error(
            'Firebase Phone Authentication is not configured in frontend/.env.',
          );
        }
        const response = await api.post<RequestOtpResponse>(
          '/auth/password/request-otp',
          { identifier, channel },
        );
        if (response.data.deliveryMode === 'FIREBASE' || channel === 'PHONE') {
          const confirmation = await sendFirebasePhoneOtp(identifier);
          onFirebaseConfirmationChange?.(confirmation);
          return {
            ...response.data,
            message:
              'A fresh 6-digit SMS OTP has been sent via Firebase. It expires in 5 minutes.',
          };
        }
        onFirebaseConfirmationChange?.(null);
        return response.data;
      }}
    />
  );
}
