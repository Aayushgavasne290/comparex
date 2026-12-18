import { LoanCompareQuery, LoanCompareResponse } from '../types/loan';
import api from './axios';

export async function compareLoans(
  query: LoanCompareQuery,
): Promise<LoanCompareResponse> {
  const response = await api.get<LoanCompareResponse>('/loans/compare', {
    params: query,
  });
  return response.data;
}
