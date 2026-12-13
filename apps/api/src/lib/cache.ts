interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  staleUntil: number;
}

export class TtlCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();
  private hits = 0;
  private misses = 0;

  async getOrFetch<T>(
    key: string,
    ttlMs: number,
    fetcher: () => Promise<T>,
    staleMs = Math.max(ttlMs * 20, 15 * 60_000),
  ): Promise<T> {
    const now = Date.now();
    const existing = this.store.get(key) as CacheEntry<T> | undefined;
    if (existing && now < existing.expiresAt) {
      this.hits++;
      return existing.value;
    }

    const pending = this.inflight.get(key) as Promise<T> | undefined;
    if (pending) {
      return pending;
    }

    this.misses++;
    const promise = fetcher()
      .then((value) => {
        const ts = Date.now();
        // Bound memory even when many distinct markets are requested.
        if (this.store.size >= 1000 && !this.store.has(key)) {
          this.store.delete(this.store.keys().next().value!);
        }
        this.store.set(key, {
          value,
          expiresAt: ts + ttlMs,
          staleUntil: ts + Math.min(staleMs, 24 * 3600_000),
        });
        this.inflight.delete(key);
        return value;
      })
      .catch((err) => {
        this.inflight.delete(key);
        if (existing && Date.now() < existing.staleUntil) {
          return existing.value;
        }
        throw err;
      });

    this.inflight.set(key, promise);
    return promise;
  }

  stats() {
    return {
      entries: this.store.size,
      hits: this.hits,
      misses: this.misses,
    };
  }
}
