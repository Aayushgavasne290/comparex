import api from './axios';
import { AuthResponse, UpdateProfileInput, User } from '../types/auth';

export interface CheckDisplayNameResponse {
  valid: boolean;
  available: boolean;
  reason?: string;
}

export async function checkDisplayName(
  name: string,
): Promise<CheckDisplayNameResponse> {
  const response = await api.get<CheckDisplayNameResponse>(
    '/auth/profile/check-name',
    { params: { name } },
  );
  return response.data;
}

export async function updateMyProfile(
  payload: UpdateProfileInput,
): Promise<{ user: User; message: string }> {
  const response = await api.patch<AuthResponse & { message: string }>(
    '/auth/profile',
    payload,
  );
  return response.data;
}
