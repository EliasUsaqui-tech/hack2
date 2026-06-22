import { api } from './client';
import type { SectorListResponse, SectorStoryResponse } from '../types/api';

export async function listSectors(signal?: AbortSignal): Promise<SectorListResponse> {
  const { data } = await api.get<SectorListResponse>('/sectors', { signal });
  return data;
}

export async function getSectorStory(id: string, signal?: AbortSignal): Promise<SectorStoryResponse> {
  const { data } = await api.get<SectorStoryResponse>(`/sectors/${id}/story`, { signal });
  return data;
}
