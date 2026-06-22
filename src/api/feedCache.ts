import type { Signal } from '../types/api';

export interface FeedCache {
  key: string;
  items: Signal[];
  cursor: string | null;
  hasMore: boolean;
  totalEstimate: number;
  scrollY: number;
}

let feedCache: FeedCache | null = null;

export function getFeedCache(): FeedCache | null {
  return feedCache;
}

export function setFeedCache(value: FeedCache | null): void {
  feedCache = value;
}

// Actualiza un signal específico dentro del cache (después de un PATCH).
// Si el signal no está en el cache, no hace nada.
export function patchSignalInCache(updated: Signal): void {
  if (!feedCache) return;
  const idx = feedCache.items.findIndex((s) => s.id === updated.id);
  if (idx === -1) return;
  const newItems = feedCache.items.slice();
  newItems[idx] = updated;
  feedCache = { ...feedCache, items: newItems };
}
