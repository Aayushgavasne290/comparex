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

interface OtpRequestFormProps {
  submitLabel: string;
  loadingText: string;
  onSent: (result: RequestOtpResponse, normalizedIdentifier: string) => void;
}

/**
 * Step-1 form to request a password reset OTP via Email (Gmail) or Mobile No.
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
        { identifier: normalized },
      );
      onSent(response.data, normalized);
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
        label="Get OTP on"
        options={OTP_CHANNEL_OPTIONS}
        value={channel}
        onChange={handleChannelChange}
      />

      <Input
        id="reset-otp-identifier"
        label={
          channel === 'EMAIL'
            ? 'Registered email address (Gmail)'
            : 'Registered mobile number'
        }
        type={channel === 'EMAIL' ? 'email' : 'tel'}
        autoComplete={channel === 'EMAIL' ? 'email' : 'tel'}
        accent="blue"
        value={identifier}
        error={fieldError}
        placeholder={channel === 'EMAIL' ? 'you@gmail.com' : '+91 98765 43210'}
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

interface OtpVerifyFormProps {
  identifier: string;
  otpResponse: RequestOtpResponse;
  submitLabel: string;
  loadingText: string;
  onResent: (nextResponse: RequestOtpResponse) => void;
  onChangeTarget: () => void;
  onVerify: (otp: string) => Promise<void>;
}

/**
 * Step-2 form to enter and verify a 6-digit reset OTP, with resend timer.
 */
export function OtpVerifyForm({
  identifier,
  otpResponse,
  submitLabel,
  loadingText,
  onResent,
  onChangeTarget,
  onVerify,
}: OtpVerifyFormProps) {
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(30);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);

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

  const handleResend = async () => {
    setServerError(null);
    setIsResending(true);
    try {
      const response = await api.post<RequestOtpResponse>(
        '/auth/password/request-otp',
        { identifier },
      );
      setOtp('');
      setOtpError(undefined);
      setCooldown(30);
      onResent(response.data);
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
      <Alert variant="success">{otpResponse.message}</Alert>

      {otpResponse.devOtp && (
        <Alert variant="info">
          <span className="font-semibold">Dev Mode OTP:</span>{' '}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-[#0b4ef6]">
            {otpResponse.devOtp}
          </code>{' '}
          <span className="text-xs text-slate-500">(expires in 5 min)</span>
        </Alert>
      )}

      {serverError && <Alert variant="error">{serverError}</Alert>}

      <OtpInput
        value={otp}
        error={otpError}
        disabled={isSubmitting}
        onChange={(nextOtp) => {
          setOtp(nextOtp);
          if (otpError) setOtpError(undefined);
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

      <div className="flex items-center justify-between text-xs text-slate-500">
        <button
          type="button"
          onClick={onChangeTarget}
          className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
        >
          Change email / mobile
        </button>

        <button
          type="button"
          disabled={cooldown > 0 || isResending}
          onClick={handleResend}
          className="font-semibold text-[#0b4ef6] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
        >
          {isResending
            ? 'Resending...'
            : cooldown > 0
              ? `Resend OTP in ${cooldown}s`
              : 'Resend OTP'}
        </button>
      </div>
    </form>
  );
}
