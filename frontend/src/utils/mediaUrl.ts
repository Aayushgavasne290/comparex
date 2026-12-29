import api from '../api/axios';

export function resolveMediaUrl(src?: string | null): string | null {
  const trimmed = src?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/uploads/')) {
    const base = (api.defaults.baseURL || 'http://localhost:3000').replace(
      /\/+$/,
      '',
    );
    return `${base}${trimmed}`;
  }
  return trimmed;
}
