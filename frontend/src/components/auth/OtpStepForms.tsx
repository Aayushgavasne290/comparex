import { FormEvent, useEffect, useState } from 'react';
import api from '../../api/axios';
import {
  OTP_CHANNEL_OPTIONS,
  OtpChannelType,
  RequestOtpResponse,
} from '../../types/auth';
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

    setIsSubmitting(true);
    try {
      const response = await api.post<RequestOtpResponse>(
        '/auth/password/request-otp',
        { identifier: normalized, channel },
      );
      onSent(response.data, normalized, channel);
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

      <Input
        id="reset-otp-identifier"
        label={
          channel === 'EMAIL'
            ? 'Registered email address (Gmail)'
            : 'Registered mobile number (+91XXXXXXXXXX)'
        }
        type={channel === 'EMAIL' ? 'email' : 'tel'}
        autoComplete={channel === 'EMAIL' ? 'email' : 'tel'}
        accent="blue"
        value={identifier}
        error={fieldError}
        hint={
          channel === 'PHONE'
            ? 'Include country code in E.164 format, e.g. +919876543210.'
            : undefined
        }
        placeholder={channel === 'EMAIL' ? 'you@gmail.com' : '+919876543210'}
        onChange={(e) => {
          setIdentifier(e.target.value);
          if (fieldError) setFieldError(undefined);
        }}
      />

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
        const response = await api.post<RequestOtpResponse>(
          '/auth/password/request-otp',
          { identifier, channel },
        );
        return response.data;
      }}
    />
  );
}
