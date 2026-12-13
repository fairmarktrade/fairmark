import { TtlCache } from "./cache.js";

export class CoinGeckoProvider {
  private cache = new TtlCache();
  protected apiKey: string;
  protected tier: "pro" | "demo";
  private baseUrl: string;

  private trading: boolean;
  private requests: number[] = [];
  constructor(opts?: { apiKey?: string; tier?: string; trading?: boolean }) {
    this.trading = opts?.trading ?? false;
    this.apiKey = (opts?.apiKey ?? process.env.COINGECKO_API_KEY ?? "").trim();
    const rawTier = (opts?.tier ?? process.env.COINGECKO_API_TIER ?? "pro").toLowerCase();
    this.tier = rawTier === "demo" ? "demo" : "pro";
    this.baseUrl =
      this.apiKey && this.tier === "pro"
        ? "https://pro-api.coingecko.com/api/v3"
        : "https://api.coingecko.com/api/v3";
  }

  getMode(): "analyst_pro" | "demo_key" | "public_fallback" {
    if (!this.apiKey) return "public_fallback";
    return this.tier === "pro" ? "analyst_pro" : "demo_key";
  }

  cacheStats() {
    return this.cache.stats();
  }

  protected async request<T>(path: string, ttlMs: number): Promise<T> {
    const key = `${this.baseUrl}${path}`;
    return this.cache.getOrFetch<T>(
      key,
      ttlMs,
      async () => {
        const headers: Record<string, string> = {
          accept: "application/json",
          "user-agent": "FairMark/1.0",
        };
        if (this.apiKey) {
          if (this.tier === "pro") {
            headers["x-cg-pro-api-key"] = this.apiKey;
          } else {
            headers["x-cg-demo-api-key"] = this.apiKey;
          }
        }

        for (let attempt = 0; attempt < 3; attempt++) {
          if (this.trading) {
            const now = Date.now();
            this.requests = this.requests.filter((time) => time > now - 60_000);
            if (this.requests.length >= 180) throw new Error("Market request budget reached");
            this.requests.push(now);
          }
          const res = await fetch(key, {
            headers,
            signal: AbortSignal.timeout(6000),
            redirect: "error",
          });
          if (res.status === 429 && attempt < 2 && !this.trading) {
            const retryAfter = Number(res.headers.get("retry-after"));
            const waitMs =
              Number.isFinite(retryAfter) && retryAfter > 0
                ? Math.min(retryAfter * 1000, 3_000)
                : 1_200 * (attempt + 1);
            await new Promise((resolve) => setTimeout(resolve, waitMs));
            continue;
          }
          if (!res.ok) {
            const text = await res.text().catch(() => "");
            throw new Error(`CoinGecko ${res.status} on ${path}: ${text.slice(0, 180)}`);
          }
          return (await res.json()) as T;
        }
        throw new Error(`CoinGecko 429 on ${path}: rate limit exceeded`);
      },
      this.trading ? 0 : undefined,
    );
  }
}
