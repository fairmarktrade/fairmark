import { TtlCache } from "./cache.js";
import type {
  OnchainMintMetrics,
  RawDerivativeRow,
  RawRwaToken,
} from "./consensus.js";

export interface RwaMarketSummary {
  id: string;
  symbol: string;
  name: string;
  asset_type: string;
  image?: string;
  tokenized_market_data?: {
    current_price?: number | null;
    market_cap?: number | null;
    total_volume?: number | null;
    high_24h?: number | null;
    low_24h?: number | null;
    price_change_percentage_24h?: number | null;
    last_updated?: string;
  };
}

export interface RwaDetailResponse {
  id: string;
  symbol: string;
  name: string;
  asset_type: string;
  image?: { thumb?: string; small?: string; large?: string } | string;
  tokenized_market_data?: {
    current_price?: number | null;
    market_cap?: number | null;
    total_volume?: number | null;
    high_24h?: number | null;
    low_24h?: number | null;
    price_change_percentage_24h?: number | null;
    last_updated?: string;
  };
  perps_market_data?: {
    volume_24h?: number | null;
    open_interest_24h?: number | null;
  };
  tokens?: RawRwaToken[];
}

export interface RwaListItem {
  id: string;
  symbol: string;
  name: string;
  asset_type: string;
}

export interface WalletBalanceItem {
  tokenAddress: string;
  symbol: string;
  name: string;
  network: string;
  balance: number;
  priceUsd: number | null;
  valueUsd: number | null;
  unrealizedPnlUsd?: number | null;
  unrealizedPnlPct?: number | null;
}

export class CoinGeckoClient {
  private cache = new TtlCache();
  private apiKey: string;
  private tier: "pro" | "demo";
  private baseUrl: string;

  constructor(opts?: { apiKey?: string; tier?: string }) {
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

  private async request<T>(path: string, ttlMs: number): Promise<T> {
    const key = `${this.baseUrl}${path}`;
    return this.cache.getOrFetch<T>(key, ttlMs, async () => {
      const headers: Record<string, string> = {
        accept: "application/json",
        "user-agent": "FairMark-Seeker/1.0",
      };
      if (this.apiKey) {
        if (this.tier === "pro") {
          headers["x-cg-pro-api-key"] = this.apiKey;
        } else {
          headers["x-cg-demo-api-key"] = this.apiKey;
        }
      }

      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await fetch(key, { headers });
        if (res.status === 429 && attempt < 2) {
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
    });
  }

  async getRwaMarkets(perPage = 60, page = 1): Promise<RwaMarketSummary[]> {
    return this.request<RwaMarketSummary[]>(
      `/rwas/markets?per_page=${perPage}&page=${page}`,
      60_000
    );
  }

  async getRwaList(): Promise<RwaListItem[]> {
    return this.request<RwaListItem[]>("/rwas/list", 6 * 3600_000);
  }

  async getRwaDetail(id: string): Promise<RwaDetailResponse> {
    const safeId = encodeURIComponent(id.trim().toLowerCase());
    return this.request<RwaDetailResponse>(
      `/rwas/${safeId}?tokens=true&tokenized_market_data=true&perps_market_data=true`,
      45_000
    );
  }

  async getRwaDerivatives(rwaId: string): Promise<RawDerivativeRow[]> {
    const safeId = encodeURIComponent(rwaId.trim().toLowerCase());
    return this.request<RawDerivativeRow[]>(
      `/derivatives?rwa_ids=${safeId}&contract_type=perpetual&order=open_interest_desc`,
      30_000
    );
  }

  async getRwaChart(id: string, days = 7): Promise<Array<[number, number]>> {
    const safeId = encodeURIComponent(id.trim().toLowerCase());
    try {
      const data = await this.request<{ prices?: Array<[number, number]> }>(
        `/rwas/${safeId}/market_chart?days=${days}`,
        180_000
      );
      return data.prices ?? [];
    } catch {
      return [];
    }
  }

  async getCoinMarketsByIds(ids: string[]): Promise<
    Record<
      string,
      {
        current_price: number | null;
        market_cap: number | null;
        total_volume: number | null;
        price_change_percentage_24h: number | null;
      }
    >
  > {
    const unique = Array.from(new Set(ids.filter(Boolean))).slice(0, 25);
    if (unique.length === 0) return {};
    try {
      const rows = await this.request<
        Array<{
          id: string;
          current_price?: number | null;
          market_cap?: number | null;
          total_volume?: number | null;
          price_change_percentage_24h?: number | null;
        }>
      >(
        `/coins/markets?vs_currency=usd&ids=${encodeURIComponent(unique.join(","))}`,
        45_000
      );
      const map: Record<
        string,
        {
          current_price: number | null;
          market_cap: number | null;
          total_volume: number | null;
          price_change_percentage_24h: number | null;
        }
      > = {};
      for (const r of rows) {
        map[r.id] = {
          current_price: r.current_price ?? null,
          market_cap: r.market_cap ?? null,
          total_volume: r.total_volume ?? null,
          price_change_percentage_24h: r.price_change_percentage_24h ?? null,
        };
      }
      return map;
    } catch {
      return {};
    }
  }

  /**
   * Uses Analyst/Pro onchain endpoints when key is configured; gracefully
   * returns partial/empty map in keyless fallback mode so callers can fall
   * back to per-token CoinGecko /coins/markets or RWA tokenized market data.
   */
  async getSolanaMintOnchainMetrics(
    mints: string[]
  ): Promise<Record<string, OnchainMintMetrics>> {
    const unique = Array.from(new Set(mints.filter((m) => m.length > 20)));
    if (unique.length === 0) return {};

    const out: Record<string, OnchainMintMetrics> = {};
    if (!this.apiKey || this.tier !== "pro") {
      return out;
    }

    // 1. Batch onchain prices + liquidity/volume where available
    try {
      const joined = unique.slice(0, 20).join(",");
      const resp = await this.request<{
        data?: {
          attributes?: {
            token_prices?: Record<string, string | null>;
            total_reserve_in_usd?: Record<string, string | null>;
            h24_volume_usd?: Record<string, string | null>;
            h24_price_change_percentage?: Record<string, string | null>;
          };
        };
      }>(
        `/onchain/simple/networks/solana/token_price/${encodeURIComponent(joined)}?include_24hr_vol=true&include_24hr_price_change=true&include_total_reserve_in_usd=true`,
        30_000
      );
      const attrs = resp.data?.attributes;
      for (const mint of unique) {
        const p = Number(attrs?.token_prices?.[mint] ?? "");
        const liq = Number(attrs?.total_reserve_in_usd?.[mint] ?? "");
        const vol = Number(attrs?.h24_volume_usd?.[mint] ?? "");
        const chg = Number(attrs?.h24_price_change_percentage?.[mint] ?? "");
        out[mint] = {
          mint,
          priceUsd: Number.isFinite(p) && p > 0 ? p : null,
          liquidityUsd: Number.isFinite(liq) && liq > 0 ? liq : null,
          volume24hUsd: Number.isFinite(vol) && vol > 0 ? vol : null,
          priceChange24hPct: Number.isFinite(chg) ? chg : null,
          topPoolName: null,
          topPoolDex: null,
          topPoolAddress: null,
          source: "coingecko_onchain",
        };
      }
    } catch {
      // Continue to per-token pool lookups
    }

    // 2. Top pool lookup for up to 6 Solana mints to capture exact DEX + pool TVL
    await Promise.all(
      unique.slice(0, 6).map(async (mint) => {
        try {
          const resp = await this.request<{
            data?: Array<{
              id?: string;
              attributes?: {
                name?: string;
                address?: string;
                reserve_in_usd?: string;
                volume_usd?: { h24?: string };
                base_token_price_usd?: string;
                quote_token_price_usd?: string;
              };
              relationships?: {
                dex?: { data?: { id?: string } };
                base_token?: { data?: { id?: string } };
              };
            }>;
          }>(`/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/pools?page=1`, 45_000);

          const topPool = resp.data?.[0];
          if (!topPool?.attributes) return;
          const reserve = Number(topPool.attributes.reserve_in_usd ?? "");
          const vol24 = Number(topPool.attributes.volume_usd?.h24 ?? "");
          const isBase = topPool.relationships?.base_token?.data?.id?.endsWith(mint);
          const poolPrice = Number(
            isBase
              ? topPool.attributes.base_token_price_usd
              : topPool.attributes.quote_token_price_usd
          );
          const existing = out[mint] ?? {
            mint,
            priceUsd: null,
            liquidityUsd: null,
            volume24hUsd: null,
            priceChange24hPct: null,
            topPoolName: null,
            topPoolDex: null,
            topPoolAddress: null,
            source: "coingecko_onchain" as const,
          };

          out[mint] = {
            ...existing,
            priceUsd:
              existing.priceUsd ??
              (Number.isFinite(poolPrice) && poolPrice > 0 ? poolPrice : null),
            liquidityUsd:
              existing.liquidityUsd ??
              (Number.isFinite(reserve) && reserve > 0 ? reserve : null),
            volume24hUsd:
              existing.volume24hUsd ??
              (Number.isFinite(vol24) && vol24 > 0 ? vol24 : null),
            topPoolName: topPool.attributes.name ?? null,
            topPoolDex: topPool.relationships?.dex?.data?.id ?? null,
            topPoolAddress: topPool.attributes.address ?? null,
          };
        } catch {
          // Ignore individual mint pool errors
        }
      })
    );

    return out;
  }

  /**
   * CoinGecko Dec 4, 2026 Solana Wallet API (Analyst/Pro): balances + PnL
   */
  async getSolanaWalletBalances(address: string): Promise<{
    available: boolean;
    balances: WalletBalanceItem[];
    totalValueUsd: number;
    note?: string;
  }> {
    if (!this.apiKey || this.tier !== "pro") {
      return {
        available: false,
        balances: [],
        totalValueUsd: 0,
        note: "Set COINGECKO_API_KEY (Analyst plan) in apps/api/.env to enable CoinGecko Solana Wallet API",
      };
    }

    try {
      const resp = await this.request<Record<string, unknown>>(
        `/onchain/wallets/${encodeURIComponent(address)}/balances?networks=solana`,
        30_000
      );

      // Parse flexible shape across CoinGecko Wallet API versions
      const rawItems = Array.isArray((resp as { data?: unknown[] }).data)
        ? ((resp as { data: Array<Record<string, unknown>> }).data)
        : Array.isArray((resp as { balances?: unknown[] }).balances)
          ? ((resp as { balances: Array<Record<string, unknown>> }).balances)
          : [];

      const balances: WalletBalanceItem[] = rawItems
        .map((item) => {
          const attrs = (item.attributes as Record<string, unknown> | undefined) ?? item;
          const tokenAddress = String(
            attrs.token_address ?? attrs.address ?? attrs.mint ?? ""
          );
          const symbol = String(attrs.symbol ?? attrs.token_symbol ?? "?").toUpperCase();
          const name = String(attrs.name ?? attrs.token_name ?? symbol);
          const balance = Number(attrs.balance ?? attrs.amount ?? 0) || 0;
          const priceUsd = Number(attrs.price_usd ?? attrs.price ?? "") || null;
          const valueUsd =
            Number(attrs.value_usd ?? attrs.usd_value ?? "") ||
            (priceUsd ? balance * priceUsd : null);
          return {
            tokenAddress,
            symbol,
            name,
            network: String(attrs.network ?? "solana"),
            balance,
            priceUsd,
            valueUsd,
          };
        })
        .filter((b) => b.tokenAddress && b.balance > 0)
        .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));

      const totalValueUsd = balances.reduce((s, b) => s + (b.valueUsd ?? 0), 0);
      return { available: true, balances, totalValueUsd };
    } catch (err) {
      return {
        available: false,
        balances: [],
        totalValueUsd: 0,
        note: err instanceof Error ? err.message : "Wallet API lookup failed",
      };
    }
  }
}
