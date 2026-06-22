import { api } from './client';
import type { Page, Tropel, Species, VitalState, SortKey } from '../types/api';

export interface ListTropelsParams {
  page?: number;
  size?: number;
  species?: Species | '';
  vitalState?: VitalState | '';
  sectorId?: string | '';
  q?: string;
  sort?: SortKey;
}

export async function listTropels(params: ListTropelsParams, signal?: AbortSignal): Promise<Page<Tropel>> {
  // Limpiar valores vacios
  const cleaned: Record<string, string | number> = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== undefined && v !== null) cleaned[k] = v as string | number;
  });
  const { data } = await api.get<Page<Tropel>>('/tropels', { params: cleaned, signal });
  return data;
}

export async function getTropel(id: string, signal?: AbortSignal): Promise<Tropel> {
  const { data } = await api.get<Tropel>(`/tropels/${id}`, { signal });
  return data;
}
