const ALLOWED_LOCAL_ORIGINS = /^http:\/\/(localhost|127\.0\.0\.1):517\d$/;

function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function getConfiguredFrontendOrigins(): string[] {
  const rawValues = [
    process.env.FRONTEND_ORIGIN ?? '',
    process.env.FRONTEND_URL ?? '',
  ];

  const origins = new Set<string>();
  for (const raw of rawValues) {
    for (const part of raw.split(',')) {
      const normalized = normalizeOrigin(part);
      if (normalized) {
        origins.add(normalized);
      }
    }
  }
  return Array.from(origins);
}

export function isAllowedFrontendOrigin(origin: string): boolean {
  const normalized = normalizeOrigin(origin);
  if (!normalized) {
    return false;
  }

  if (getConfiguredFrontendOrigins().includes(normalized)) {
    return true;
  }

  if (process.env.NODE_ENV !== 'production') {
    return ALLOWED_LOCAL_ORIGINS.test(normalized);
  }

  return false;
}
