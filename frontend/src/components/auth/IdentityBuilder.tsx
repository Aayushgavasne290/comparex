import { useEffect, useState } from 'react';
import { checkDisplayName } from '../../api/profile';
import {
  AVATAR_ACCESSORY_IDS,
  AVATAR_BG_COLORS,
  AVATAR_CHARACTER_IDS,
  AVATAR_EXPRESSION_IDS,
  AVATAR_HAIR_COLORS,
  AVATAR_OUTFIT_COLORS,
  AVATAR_SKIN_TONES,
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  PERSONA_OPTIONS,
  PersonaId,
  UpdateProfileInput,
} from '../../types/auth';
import {
  DISPLAY_NAME_MAX,
  generatePersonaNameSuggestions,
  getPersonaOption,
  normalizeDisplayName,
  randomizeAvatarConfig,
  validateDisplayNameInput,
} from '../../utils/identity';
import { extractApiErrorMessage } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { CompareXAvatar } from '../ui/CompareXAvatar';
import { Input } from '../ui/Input';

type BuilderStep = 'A' | 'B' | 'C';

interface IdentityBuilderProps {
  mode: 'onboarding' | 'edit';
  fullName: string;
  initialPersona?: PersonaId | null;
  initialAvatar?: AvatarConfig | null;
  initialDisplayName?: string | null;
  onSave: (payload: UpdateProfileInput) => Promise<void>;
  onSkip?: () => Promise<void> | void;
}

const CHARACTER_LABELS: Record<AvatarConfig['character'], string> = {
  NOVA: 'Nova',
  KAI: 'Kai',
  ARIA: 'Aria',
  ORION: 'Orion',
  ZARA: 'Zara',
};

const EXPRESSION_LABELS: Record<AvatarConfig['expression'], string> = {
  SMILE: 'Smile',
  COOL: 'Cool',
  FOCUSED: 'Focused',
  CHEERFUL: 'Cheerful',
  CURIOUS: 'Curious',
};

const ACCESSORY_LABELS: Record<AvatarConfig['accessory'], string> = {
  NONE: 'None',
  GLASSES: 'Glasses',
  CAP: 'Cap',
  HEADPHONES: 'Headphones',
  SCARF: 'Scarf',
};

export function IdentityBuilder({
  mode,
  fullName,
  initialPersona,
  initialAvatar,
  initialDisplayName,
  onSave,
  onSkip,
}: IdentityBuilderProps) {
  const [step, setStep] = useState<BuilderStep>('A');
  const [persona, setPersona] = useState<PersonaId>(
    initialPersona ?? 'SAVER',
  );
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(
    initialAvatar ?? { ...DEFAULT_AVATAR_CONFIG },
  );
  const [suggestions, setSuggestions] = useState<string[]>(() =>
    generatePersonaNameSuggestions(initialPersona ?? 'SAVER', fullName, 4),
  );
  const [displayName, setDisplayName] = useState<string>(() => {
    if (initialDisplayName?.trim()) return initialDisplayName.trim();
    const initial = generatePersonaNameSuggestions(
      initialPersona ?? 'SAVER',
      fullName,
      1,
    );
    return initial[0] ?? normalizeDisplayName(fullName).slice(0, DISPLAY_NAME_MAX);
  });

  const [nameError, setNameError] = useState<string | null>(null);
  const [nameStatus, setNameStatus] = useState<
    'idle' | 'checking' | 'available' | 'unavailable'
  >('idle');
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const selectedPersonaOption = getPersonaOption(persona) ?? PERSONA_OPTIONS[0];

  const handlePersonaChange = (nextPersona: PersonaId) => {
    setPersona(nextPersona);
    const nextOption = getPersonaOption(nextPersona);
    if (nextOption && mode === 'onboarding') {
      setAvatarConfig((prev) => ({
        ...prev,
        character: nextOption.recommendedChar,
      }));
    }
    const nextSuggestions = generatePersonaNameSuggestions(
      nextPersona,
      fullName,
      4,
    );
    setSuggestions(nextSuggestions);
    if (mode === 'onboarding' && nextSuggestions[0]) {
      setDisplayName(nextSuggestions[0]);
      setNameError(null);
      setNameStatus('idle');
    }
  };

  const handleRegenerateNames = () => {
    const fresh = generatePersonaNameSuggestions(persona, fullName, 4);
    setSuggestions(fresh);
    if (fresh[0]) {
      setDisplayName(fresh[0]);
      setNameError(null);
      setNameStatus('idle');
    }
  };

  const handleSurpriseMe = () => {
    setAvatarConfig(randomizeAvatarConfig());
  };

  useEffect(() => {
    if (step !== 'C') return;
    const localError = validateDisplayNameInput(displayName);
    if (localError) {
      setNameError(localError);
      setNameStatus('idle');
      return;
    }
    setNameError(null);
    setNameStatus('checking');

    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await checkDisplayName(normalizeDisplayName(displayName));
        if (!active) return;
        if (!res.valid || !res.available) {
          setNameError(res.reason ?? 'That display name is unavailable.');
          setNameStatus('unavailable');
        } else {
          setNameError(null);
          setNameStatus('available');
        }
      } catch {
        if (active) {
          setNameStatus('idle');
        }
      }
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [displayName, step]);

  const handleFinalSubmit = async () => {
    setServerError(null);
    const trimmed = normalizeDisplayName(displayName);
    const localErr = validateDisplayNameInput(trimmed);
    if (localErr) {
      setNameError(localErr);
      setStep('C');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        persona,
        avatarConfig,
        displayName: trimmed,
      });
    } catch (err) {
      setServerError(
        extractApiErrorMessage(err, 'Could not save your CompareX identity.'),
      );
    } finally {
      setSaving(false);
    }
  };

  const stepTabs: Array<{ id: BuilderStep; title: string }> = [
    { id: 'A', title: '1. Persona' },
    { id: 'B', title: '2. Avatar' },
    { id: 'C', title: '3. Name' },
  ];

  return (
    <div className="space-y-5">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      {/* Accessible Step Switcher */}
      <div
        role="tablist"
        aria-label="CompareX identity steps"
        className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5"
      >
        {stepTabs.map((tab) => {
          const active = step === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStep(tab.id)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                active
                  ? 'bg-white text-[#155eef] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.title}
            </button>
          );
        })}
      </div>

      {/* Live Preview Header */}
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          <CompareXAvatar
            config={avatarConfig}
            size="2xl"
            shape="rounded"
            label={`${displayName || fullName} avatar preview`}
            className="ring-2 ring-white shadow-md hover:scale-105"
          />
          <div className="min-w-0">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${selectedPersonaOption.badgeClass}`}
            >
              {selectedPersonaOption.label}
            </span>
            <p className="mt-1.5 truncate text-lg font-bold text-slate-900">
              {displayName.trim() || fullName}
            </p>
            <p className="text-xs text-slate-500">
              {selectedPersonaOption.tagline}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={handleSurpriseMe}
          className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold"
        >
          Surprise me
        </Button>
      </div>

      {/* Step A: Pick your financial persona */}
      {step === 'A' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Pick your financial persona
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose the style that fits your money goals—this tailors your badge and display name ideas.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Financial persona"
            className="grid gap-2.5 sm:grid-cols-2"
          >
            {PERSONA_OPTIONS.map((option) => {
              const selected = persona === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handlePersonaChange(option.id)}
                  className={`flex flex-col rounded-2xl border p-3.5 text-left transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                    selected
                      ? 'border-[#155eef] bg-blue-50/50 ring-1 ring-[#155eef]/20 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {option.label}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${option.badgeClass}`}
                    >
                      {option.id}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            {onSkip ? (
              <button
                type="button"
                onClick={() => void onSkip()}
                className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
              >
                Use default avatar &amp; skip
              </button>
            ) : (
              <span />
            )}
            <Button
              type="button"
              variant="brand"
              onClick={() => setStep('B')}
              className="rounded-xl px-5 py-2.5 text-sm"
            >
              Next: Customize Avatar
            </Button>
          </div>
        </div>
      )}

      {/* Step B: Avatar Builder */}
      {step === 'B' && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">
                Base character
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_CHARACTER_IDS.map((charId) => {
                  const active = avatarConfig.character === charId;
                  return (
                    <button
                      key={charId}
                      type="button"
                      onClick={() =>
                        setAvatarConfig((prev) => ({ ...prev, character: charId }))
                      }
                      aria-pressed={active}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                        active
                          ? 'border-[#155eef] bg-blue-50 text-[#155eef]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CompareXAvatar
                        config={{ ...avatarConfig, character: charId }}
                        size="xs"
                      />
                      <span>{CHARACTER_LABELS[charId]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">
                  Expression
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_EXPRESSION_IDS.map((exp) => (
                    <button
                      key={exp}
                      type="button"
                      onClick={() =>
                        setAvatarConfig((prev) => ({ ...prev, expression: exp }))
                      }
                      aria-pressed={avatarConfig.expression === exp}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                        avatarConfig.expression === exp
                          ? 'border-[#155eef] bg-blue-50 text-[#155eef] font-semibold'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {EXPRESSION_LABELS[exp]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">
                  Accessory
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_ACCESSORY_IDS.map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() =>
                        setAvatarConfig((prev) => ({ ...prev, accessory: acc }))
                      }
                      aria-pressed={avatarConfig.accessory === acc}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                        avatarConfig.accessory === acc
                          ? 'border-[#155eef] bg-blue-50 text-[#155eef] font-semibold'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {ACCESSORY_LABELS[acc]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Color Swatches */}
            <div className="grid gap-3 sm:grid-cols-2">
              <SwatchRow
                label="Background"
                colors={AVATAR_BG_COLORS}
                selectedHex={avatarConfig.bgColor}
                onSelect={(hex) =>
                  setAvatarConfig((prev) => ({ ...prev, bgColor: hex }))
                }
              />
              <SwatchRow
                label="Skin tone"
                colors={AVATAR_SKIN_TONES}
                selectedHex={avatarConfig.skinTone}
                onSelect={(hex) =>
                  setAvatarConfig((prev) => ({ ...prev, skinTone: hex }))
                }
              />
              <SwatchRow
                label="Hair color"
                colors={AVATAR_HAIR_COLORS}
                selectedHex={avatarConfig.hairColor}
                onSelect={(hex) =>
                  setAvatarConfig((prev) => ({ ...prev, hairColor: hex }))
                }
              />
              <SwatchRow
                label="Outfit color"
                colors={AVATAR_OUTFIT_COLORS}
                selectedHex={avatarConfig.outfitColor}
                onSelect={(hex) =>
                  setAvatarConfig((prev) => ({ ...prev, outfitColor: hex }))
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStep('A')}
              className="rounded-xl px-4 py-2 text-sm"
            >
              Back
            </Button>
            <Button
              type="button"
              variant="brand"
              onClick={() => setStep('C')}
              className="rounded-xl px-5 py-2.5 text-sm"
            >
              Next: Pick Display Name
            </Button>
          </div>
        </div>
      )}

      {/* Step C: Display Name */}
      {step === 'C' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Choose your display name
              </h3>
              <p className="text-xs text-slate-500">
                Pick a suggestion or enter your own (3–24 characters).
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleRegenerateNames}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              Regenerate ideas
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => {
              const selected =
                normalizeDisplayName(displayName).toLowerCase() ===
                suggestion.toLowerCase();
              return (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setDisplayName(suggestion);
                    setNameError(null);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] ${
                    selected
                      ? 'border-[#155eef] bg-blue-50 text-[#155eef]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {suggestion}
                </button>
              );
            })}
          </div>

          <div>
            <Input
              id="identity-display-name"
              label="Custom display name"
              type="text"
              accent="blue"
              maxLength={DISPLAY_NAME_MAX}
              value={displayName}
              error={nameError ?? undefined}
              placeholder="Smart Saver Aarav"
              onChange={(e) => setDisplayName(e.target.value)}
            />
            {!nameError && (
              <p className="mt-1 text-xs text-slate-500">
                {nameStatus === 'checking' && 'Checking availability...'}
                {nameStatus === 'available' && (
                  <span className="font-medium text-emerald-700">
                    Looks good! That display name is available.
                  </span>
                )}
                {nameStatus === 'idle' &&
                  `${normalizeDisplayName(displayName).length}/${DISPLAY_NAME_MAX} characters`}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStep('B')}
              className="rounded-xl px-4 py-2 text-sm"
            >
              Back
            </Button>
            <Button
              type="button"
              variant="brand"
              loading={saving}
              loadingText="Saving identity..."
              disabled={Boolean(nameError) || nameStatus === 'unavailable'}
              onClick={() => void handleFinalSubmit()}
              className="rounded-xl px-5 py-2.5 text-sm"
            >
              {mode === 'onboarding'
                ? 'Save Identity & Continue'
                : 'Save Profile Changes'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

interface SwatchRowProps {
  label: string;
  colors: ReadonlyArray<{ hex: string; label: string }>;
  selectedHex: string;
  onSelect: (hex: string) => void;
}

function SwatchRow({ label, colors, selectedHex, onSelect }: SwatchRowProps) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-700">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((swatch) => {
          const active = swatch.hex.toLowerCase() === selectedHex.toLowerCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              title={swatch.label}
              aria-label={`${label}: ${swatch.label}`}
              aria-pressed={active}
              onClick={() => onSelect(swatch.hex)}
              style={{ backgroundColor: swatch.hex }}
              className={`h-7 w-7 rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] focus-visible:ring-offset-1 ${
                active
                  ? 'scale-110 border-[#155eef] ring-2 ring-[#155eef]/40'
                  : 'border-slate-300/90 hover:scale-105'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
