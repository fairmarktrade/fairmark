import { describe, expect, it, vi } from "vitest";
import { TtlCache } from "./cache.js";

describe("TtlCache stale fallback", () => {
  it("returns stale cached value when upstream throws a 429 rate limit", async () => {
    vi.useFakeTimers();
    try {
      const cache = new TtlCache();
      const first = await cache.getOrFetch("rwa:nvidia", 1_000, async () => ({ price: 133.56 }), 60_000);
      expect(first.price).toBe(133.56);

      vi.advanceTimersByTime(5_000);
      const fallback = await cache.getOrFetch<{ price: number }>(
        "rwa:nvidia",
        1_000,
        async () => {
          throw new Error("CoinGecko 429 rate limited");
        },
        60_000
      );
      expect(fallback.price).toBe(133.56);
    } finally {
      vi.useRealTimers();
    }
  });
});
