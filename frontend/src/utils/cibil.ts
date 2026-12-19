import { useEffect, useState } from 'react';

const STORAGE_PREFIX = 'comparex_cibil_';
const CIBIL_EVENT = 'comparex:cibil-changed';

export const MIN_CIBIL_SCORE = 300;
export const MAX_CIBIL_SCORE = 900;

export interface CibilBand {
  label: 'Needs work' | 'Fair' | 'Good' | 'Excellent';
  badgeClass: string;
  guidance: string;
}

export function isValidCibilScore(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= MIN_CIBIL_SCORE &&
    value <= MAX_CIBIL_SCORE
  );
}

export function getCibilBand(score: number): CibilBand {
  if (score >= 750) {
    return {
      label: 'Excellent',
      badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      guidance: 'Eligible for top-tier rates and fastest approvals.',
    };
  }
  if (score >= 650) {
    return {
      label: 'Good',
      badgeClass: 'bg-blue-50 text-[#155eef] ring-blue-600/20',
      guidance: 'Standard bank rates apply across most lenders.',
    };
  }
  if (score >= 550) {
    return {
      label: 'Fair',
      badgeClass: 'bg-amber-50 text-amber-700 ring-amber-600/20',
      guidance: 'Lenders may ask for a co-applicant or slightly higher rates.',
    };
  }
  return {
    label: 'Needs work',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    guidance: 'Secured products or credit building may be required first.',
  };
}

export function getUserCibilScore(userId: string): number | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = Number(raw);
    return isValidCibilScore(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveUserCibilScore(userId: string, score: number): void {
  if (!isValidCibilScore(score)) return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userId}`, String(score));
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  window.dispatchEvent(
    new CustomEvent<{ userId: string; score: number }>(CIBIL_EVENT, {
      detail: { userId, score },
    }),
  );
}

export function useCibilScore(userId: string | undefined) {
  const [score, setScore] = useState<number | null>(() =>
    userId ? getUserCibilScore(userId) : null,
  );

  useEffect(() => {
    if (!userId) {
      setScore(null);
      return;
    }
    setScore(getUserCibilScore(userId));

    const handleChange = (event: Event) => {
      const customEvent = event as CustomEvent<{
        userId: string;
        score: number;
      }>;
      if (customEvent.detail?.userId === userId) {
        setScore(customEvent.detail.score);
      }
    };

    window.addEventListener(CIBIL_EVENT, handleChange);
    return () => window.removeEventListener(CIBIL_EVENT, handleChange);
  }, [userId]);

  const updateScore = (nextScore: number) => {
    if (!userId || !isValidCibilScore(nextScore)) return;
    setScore(nextScore);
    saveUserCibilScore(userId, nextScore);
  };

  return { cibilScore: score, updateCibilScore: updateScore };
}
