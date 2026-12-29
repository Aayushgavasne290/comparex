import { ChangeEvent, InputHTMLAttributes } from 'react';
import { extractIndianPhoneDigits } from '../../utils/validation';

interface PhoneInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange' | 'inputMode' | 'maxLength'
  > {
  id: string;
  label: string;
  value: string;
  onValueChange: (digits: string) => void;
  error?: string;
  hint?: string;
  accent?: 'emerald' | 'blue';
}

/**
 * Mobile number input with a permanent non-editable +91 India country code prefix
 * that captures a clean 10-digit mobile number.
 */
export function PhoneInput({
  id,
  label,
  value,
  onValueChange,
  error,
  hint = 'Enter your 10-digit mobile number (e.g. 9876543210).',
  placeholder = '9876543210',
  accent = 'blue',
  className = '',
  ...props
}: PhoneInputProps) {
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  const focusContainerClass = error
    ? 'border-red-400 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/20'
    : accent === 'blue'
      ? 'border-slate-200 focus-within:border-[#0b4ef6] focus-within:ring-2 focus-within:ring-[#0b4ef6]/15'
      : 'border-slate-300 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/20';

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onValueChange(extractIndianPhoneDigits(event.target.value));
  };

  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-slate-700"
        >
          {label}
        </label>
      )}
      <div
        className={`flex items-stretch overflow-hidden rounded-xl border bg-white transition ${
          label ? 'mt-1.5' : ''
        } ${focusContainerClass}`}
      >
        <span
          aria-hidden="true"
          className="flex select-none items-center border-r border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700"
        >
          +91
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={14}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          value={value}
          placeholder={placeholder}
          onChange={handleChange}
          className={`block w-full bg-transparent px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${className}`}
          {...props}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
