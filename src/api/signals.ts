import { api } from './client';
import type { Signal, SignalFeed, SignalType, Severity, SignalStatus, UpdatableStatus } from '../types/api';

export interface FeedParams {
  cursor?: string | null;
  limit?: number;
  signalType?: SignalType | '';
  severity?: Severity | '';
  status?: SignalStatus | '';
  q?: string;
}

export async function getSignalsFeed(params: FeedParams, signal?: AbortSignal): Promise<SignalFeed> {
  const cleaned: Record<string, string | number> = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== undefined && v !== null) cleaned[k] = v as string | number;
  });
  const { data } = await api.get<SignalFeed>('/signals/feed', { params: cleaned, signal });
  return data;
}

export async function getSignal(id: string, signal?: AbortSignal): Promise<Signal> {
  const { data } = await api.get<Signal>(`/signals/${id}`, { signal });
  return data;
}

export async function updateSignalStatus(id: string, status: UpdatableStatus): Promise<Signal> {
  const { data } = await api.patch<Signal>(`/signals/${id}/status`, { status });
  return data;
}
