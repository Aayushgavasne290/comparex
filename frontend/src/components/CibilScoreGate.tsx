import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getCibilBand,
  isValidCibilScore,
  MAX_CIBIL_SCORE,
  MIN_CIBIL_SCORE,
  useCibilScore,
} from '../utils/cibil';
import { CibilGaugeIllustration } from './illustrations/FlowStateIllustrations';
import { CompareXLogo } from './ui/CompareXLogo';

interface CibilScoreGateProps {
  toolName: string;
  children: (cibilScore: number) => ReactNode;
}

const PRESET_SCORES = [650, 720, 760, 810] as const;

export function CibilScoreGate({ toolName, children }: CibilScoreGateProps) {
  const { user } = useAuth();
  const { cibilScore, updateCibilScore } = useCibilScore(user?.id);

  const [inputValue, setInputValue] = useState(() =>
    cibilScore ? String(cibilScore) : '750',
  );
  const [confirmedForVisit, setConfirmedForVisit] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cibilScore !== null && !editing && !confirmedForVisit) {
      setInputValue(String(cibilScore));
    }
  }, [cibilScore, editing, confirmedForVisit]);

  if (!user) {
    return null;
  }

  const parsedPreview = Number(inputValue);
  const previewBand = isValidCibilScore(parsedPreview)
    ? getCibilBand(parsedPreview)
    : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const numeric = Number(inputValue.trim());
    if (!isValidCibilScore(numeric)) {
      setError(
        `Enter a whole CIBIL score between ${MIN_CIBIL_SCORE} and ${MAX_CIBIL_SCORE}.`,
      );
      return;
    }
    setError(null);
    updateCibilScore(numeric);
    setConfirmedForVisit(true);
    setEditing(false);
  };

  if (cibilScore === null || !confirmedForVisit || editing) {
    const isInitialEntry = !confirmedForVisit;
    return (
      <section
        aria-label="CIBIL score setup"
        className="mx-auto max-w-3xl px-4 py-10 sm:px-6"
      >
        <div className="rounded-[24px] border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_210px]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CompareXLogo theme="light" size="sm" />
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#155eef]">
                  Credit Profile Required
                </div>
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                {isInitialEntry
                  ? `Enter your CIBIL score to open ${toolName}`
                  : 'Update your CIBIL score'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                CompareX checks your CIBIL score before opening {toolName} so
                eligibility notes and lender thresholds match your profile.
              </p>
            </div>

            <div className="mx-auto w-44 shrink-0 sm:w-48">
              <CibilGaugeIllustration
                score={isValidCibilScore(parsedPreview) ? parsedPreview : 750}
                className="h-auto w-full"
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="cibil-score-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  CIBIL Score ({MIN_CIBIL_SCORE}–{MAX_CIBIL_SCORE})
                </label>
                {previewBand && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${previewBand.badgeClass}`}
                  >
                    {previewBand.label}
                  </span>
                )}
              </div>

              <input
                id="cibil-score-input"
                type="number"
                min={MIN_CIBIL_SCORE}
                max={MAX_CIBIL_SCORE}
                step={1}
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="750"
                className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-semibold tabular-nums text-slate-900 transition focus:border-[#155eef] focus:outline-none focus:ring-2 focus:ring-[#155eef]/15"
              />

              {error && (
                <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
                  {error}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">Quick select</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESET_SCORES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setInputValue(String(preset));
                      setError(null);
                    }}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                      Number(inputValue) === preset
                        ? 'border-[#155eef] bg-blue-50 text-[#155eef]'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {previewBand && (
              <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                {previewBand.guidance}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#155eef] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0940d1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] focus-visible:ring-offset-2"
              >
                {isInitialEntry ? `Continue to ${toolName}` : 'Save CIBIL Score'}
              </button>

              {!isInitialEntry && cibilScore !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue(String(cibilScore));
                    setError(null);
                    setEditing(false);
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
    );
  }

  const band = getCibilBand(cibilScore);

  return (
    <div>
      <div className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <span className="font-medium text-slate-500">Your CIBIL score:</span>
            <span className="font-bold tabular-nums text-slate-900">
              {cibilScore}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${band.badgeClass}`}
            >
              {band.label}
            </span>
            <span className="hidden text-xs text-slate-500 md:inline">
              · {band.guidance}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setInputValue(String(cibilScore));
              setEditing(true);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
          >
            Update CIBIL
          </button>
        </div>
      </div>

      {children(cibilScore)}
    </div>
  );
}
