import { FormEvent, useEffect, useState } from 'react';
import {
  adminLogin,
  AdminLoginChallenge,
  adminResendOtp,
  adminVerifyOtp,
} from '../../api/admin';
import { User } from '../../types/auth';
import {
  extractApiErrorMessage,
  validateEmail,
  validateLoginPassword,
  validateOtpCode,
} from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { CompareXLogo } from '../ui/CompareXLogo';
import { Input } from '../ui/Input';
import { OtpInput } from '../ui/OtpInput';
import { PasswordToggle } from '../ui/PasswordToggle';

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface AdminLoginViewProps {
  onSuccess: (admin: User) => void;
}

export function AdminLoginView({ onSuccess }: AdminLoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [challenge, setChallenge] = useState<AdminLoginChallenge | null>(null);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [expiryLeft, setExpiryLeft] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  useEffect(() => {
    if (!challenge || expiryLeft <= 0) return;
    const t = window.setTimeout(() => setExpiryLeft((p) => Math.max(0, p - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [challenge, expiryLeft]);

  useEffect(() => {
    if (!challenge || cooldownLeft <= 0) return;
    const t = window.setTimeout(() => setCooldownLeft((p) => Math.max(0, p - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [challenge, cooldownLeft]);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailErr = validateEmail(email);
    const passErr = validateLoginPassword(password);
    if (emailErr || passErr) {
      setError(emailErr || passErr || 'Invalid credentials.');
      return;
    }

    setSubmitting(true);
    try {
      const next = await adminLogin(email.trim().toLowerCase(), password);
      setChallenge(next);
      setOtp('');
      setExpiryLeft(next.expiresInSeconds);
      setCooldownLeft(next.cooldownSeconds);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to verify credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError(null);

    if (expiryLeft <= 0) {
      setError('OTP expired. Request a new code.');
      return;
    }
    const otpErr = validateOtpCode(otp);
    if (otpErr) {
      setError(otpErr);
      return;
    }

    setSubmitting(true);
    try {
      const admin = await adminVerifyOtp(challenge.challengeToken, otp.trim());
      onSuccess(admin);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Invalid OTP code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!challenge) return;
    setError(null);
    setResending(true);
    try {
      const next = await adminResendOtp(challenge.challengeToken);
      setChallenge(next);
      setOtp('');
      setExpiryLeft(next.expiresInSeconds);
      setCooldownLeft(next.cooldownSeconds);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to resend OTP right now.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f172a] px-4 py-10">
      <Card className="w-full max-w-md border-slate-200/90 p-7 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <CompareXLogo theme="light" size="md" />
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Restricted
          </span>
        </div>

        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {challenge ? 'Verify Email OTP' : 'Sign in to Operations'}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {challenge
            ? `Enter the 6-digit verification code sent to ${challenge.maskedEmail}.`
            : 'Enter your administrator credentials to receive a 6-digit verification code.'}
        </p>

        {error && (
          <div className="mt-4">
            <Alert variant="error">{error}</Alert>
          </div>
        )}

        {!challenge ? (
          <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
            <Input
              id="admin-email"
              label="Administrator email"
              type="email"
              autoComplete="username"
              accent="blue"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />

            <Input
              id="admin-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              accent="blue"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              rightElement={
                <PasswordToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((p) => !p)}
                />
              }
            />

            <Button
              type="submit"
              variant="brand"
              fullWidth
              loading={submitting}
              loadingText="Checking credentials..."
              className="rounded-xl py-2.5"
            >
              Continue with Email OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} noValidate className="mt-5 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              <span className="font-medium text-slate-600">OTP expires in</span>
              <span
                className={`font-semibold tabular-nums ${
                  expiryLeft <= 0 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {expiryLeft <= 0 ? 'Expired' : formatCountdown(expiryLeft)}
              </span>
            </div>

            <OtpInput
              label="6-digit Email OTP"
              value={otp}
              onChange={setOtp}
              disabled={submitting || expiryLeft <= 0}
            />

            <Button
              type="submit"
              variant="brand"
              fullWidth
              loading={submitting}
              loadingText="Verifying OTP..."
              className="rounded-xl py-2.5"
            >
              Verify &amp; Open Console
            </Button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setChallenge(null);
                  setOtp('');
                  setError(null);
                }}
                className="font-semibold text-slate-500 hover:text-slate-800"
              >
                Change account
              </button>

              <button
                type="button"
                disabled={cooldownLeft > 0 || resending}
                onClick={handleResend}
                className="font-semibold text-[#0b4ef6] disabled:cursor-not-allowed disabled:text-slate-400"
              >
                {resending
                  ? 'Sending...'
                  : cooldownLeft > 0
                    ? `Resend in ${cooldownLeft}s`
                    : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
