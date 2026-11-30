// Client-side in-memory cache for Admin Dashboard datasets

interface CacheStore {
  data: Record<string, unknown>;
  fetchedTabs: Set<string>;
  lastFetched: Record<string, number>;
}

const cache: CacheStore = {
  data: {},
  fetchedTabs: new Set(),
  lastFetched: {},
};

export const dashboardCache = {
  get<T = unknown>(key: string): T | null {
    if (!cache.fetchedTabs.has(key)) return null;
    return (cache.data[key] as T) ?? null;
  },

  set<T = unknown>(key: string, data: T): void {
    cache.fetchedTabs.add(key);
    cache.data[key] = data;
    cache.lastFetched[key] = Date.now();
  },

  has(key: string): boolean {
    return cache.fetchedTabs.has(key);
  },

  invalidate(key?: string): void {
    if (key) {
      cache.fetchedTabs.delete(key);
      delete cache.data[key];
      delete cache.lastFetched[key];
    } else {
      cache.fetchedTabs.clear();
      cache.data = {};
      cache.lastFetched = {};
    }
  },

  getLastFetched(key: string): number | null {
    return cache.lastFetched[key] || null;
  },
};
