import api from './axios';

export type AnnouncementType = 'INFO' | 'NEW' | 'WARNING' | 'SUCCESS';

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  type: AnnouncementType;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
}

export interface SaveAnnouncementInput {
  title: string;
  message: string;
  type: AnnouncementType;
  isActive?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}

export async function fetchActiveAnnouncements(): Promise<AnnouncementItem[]> {
  const response = await api.get<AnnouncementItem[]>('/announcements/active');
  return response.data;
}

export async function fetchAdminAnnouncements(): Promise<AnnouncementItem[]> {
  const response = await api.get<AnnouncementItem[]>('/announcements/admin');
  return response.data;
}

export async function createAnnouncement(
  payload: SaveAnnouncementInput,
): Promise<AnnouncementItem> {
  const response = await api.post<AnnouncementItem>('/announcements', payload);
  return response.data;
}

export async function updateAnnouncement(
  id: string,
  payload: Partial<SaveAnnouncementInput>,
): Promise<AnnouncementItem> {
  const response = await api.patch<AnnouncementItem>(
    `/announcements/${id}`,
    payload,
  );
  return response.data;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await api.delete(`/announcements/${id}`);
}
