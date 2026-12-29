import { BankFdInstitution } from '../data/fdRates';
import api from './axios';

export interface FdInstitutionsResponse {
  totalStoredProducts: number;
  institutions: BankFdInstitution[];
}

export async function fetchFdInstitutions(): Promise<FdInstitutionsResponse> {
  const response = await api.get<FdInstitutionsResponse>('/fd/institutions');
  return response.data;
}

export async function trackFdComparison(params: {
  principal: number;
  durationMonths: number;
  category: string;
}): Promise<void> {
  await api.post('/fd/track', params);
}
