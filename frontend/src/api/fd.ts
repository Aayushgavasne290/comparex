import { FdCompareQuery, FdCompareResponse } from '../types/fd';
import api from './axios';

export async function compareFds(
  query: FdCompareQuery,
): Promise<FdCompareResponse> {
  const response = await api.get<FdCompareResponse>('/fd/compare', {
    params: query,
  });
  return response.data;
}
