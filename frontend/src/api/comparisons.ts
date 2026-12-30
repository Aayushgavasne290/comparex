import api from './axios';

export type ComparisonToolType = 'FD' | 'LOANS' | 'CARDS';

export interface SavedComparisonRecord {
  id: string;
  userId: string;
  tool: ComparisonToolType;
  title: string;
  authorDisplayName: string | null;
  shareToken: string;
  inputSummary: Record<string, string | number | boolean | null>;
  resultSummary: Array<Record<string, string | number | boolean | null>>;
  createdAt: string;
}

export interface SharedComparisonPublic {
  shareToken: string;
  tool: ComparisonToolType;
  title: string;
  authorDisplayName: string | null;
  inputSummary: Record<string, string | number | boolean | null>;
  resultSummary: Array<Record<string, string | number | boolean | null>>;
  createdAt: string;
}

export async function saveComparisonSnapshot(payload: {
  tool: ComparisonToolType;
  title: string;
  inputSummary: Record<string, string | number | boolean | null>;
  resultSummary: Array<Record<string, string | number | boolean | null>>;
}): Promise<SavedComparisonRecord> {
  const response = await api.post<SavedComparisonRecord>('/comparisons', payload);
  return response.data;
}

export async function fetchMySavedComparisons(): Promise<SavedComparisonRecord[]> {
  const response = await api.get<SavedComparisonRecord[]>('/comparisons');
  return response.data;
}

export async function deleteMySavedComparison(id: string): Promise<void> {
  await api.delete(`/comparisons/${id}`);
}

export async function fetchSharedComparison(
  shareToken: string,
): Promise<SharedComparisonPublic> {
  const response = await api.get<SharedComparisonPublic>(
    `/comparisons/shared/${encodeURIComponent(shareToken)}`,
  );
  return response.data;
}
