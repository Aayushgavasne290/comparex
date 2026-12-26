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
