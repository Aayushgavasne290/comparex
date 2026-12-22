import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { PasswordToggle } from '../components/ui/PasswordToggle';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useAuth } from '../context/AuthContext';
import { ROLE_OPTIONS, UserRole } from '../types/auth';
import {
  extractApiErrorMessage,
  validateEmail,
  validateLoginPassword,
} from '../utils/validation';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accessRole, setAccessRole] = useState<UserRole>('USER');
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);

    const nextErrors: FieldErrors = {};
    const emailError = validateEmail(email);
    const passwordError = validateLoginPassword(password);

    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const signedInUser = await login({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      });
      const destination =
        accessRole === 'ADMIN' && signedInUser.role === 'ADMIN'
          ? '/admin'
          : '/dashboard';
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Invalid email or password'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      activeTab="login"
      eyebrow="Welcome back"
      title="Sign in to your account"
      subtitle="Enter your email and password for full member access."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError && <Alert variant="error">{serverError}</Alert>}

        <Input
          id="login-email"
          label="Email address"
          type="email"
          autoComplete="email"
          accent="blue"
          value={email}
          error={fieldErrors.email}
          placeholder="you@example.com"
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#0b4ef6] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            label=""
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            accent="blue"
            value={password}
            error={fieldErrors.password}
            placeholder="Enter your password"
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
        </div>

        <SegmentedControl
          label="Access role"
          options={ROLE_OPTIONS}
          value={accessRole}
          onChange={setAccessRole}
        />

        <label
          htmlFor="login-remember-me"
          className="flex cursor-pointer select-none items-center gap-2.5 text-xs font-medium text-slate-600"
        >
          <input
            id="login-remember-me"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#0b4ef6] focus:ring-2 focus:ring-[#0b4ef6]/20"
          />
          <span>Keep me logged in for 30 days</span>
        </label>

        <Button
          type="submit"
          variant="brand"
          fullWidth
          loading={isSubmitting}
          loadingText="Signing in..."
          className="mt-2 rounded-xl py-3"
        >
          Sign In
        </Button>
      </form>
    </AuthLayout>
  );
}
