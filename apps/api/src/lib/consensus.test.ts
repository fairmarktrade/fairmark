import { describe, expect, it } from "vitest";
import {
  computeTrimmedWeightedMark,
  detectSymbolCollisions,
  estimateSlippageBps,
  reconcileRwaMarket,
} from "./consensus.js";
import { resolveSharedTextToRwa } from "./resolver.js";
import { getMarketSessionStatus } from "./session.js";

describe("FairMark Consensus & Mint Ranking Engine", () => {
  it("computes OI-weighted trimmed median ignoring stale & fake-OI trap venues", () => {
    const now = 1_796_473_000;
    const res = reconcileRwaMarket({
      rwaName: "Nvidia",
      rwaSymbol: "nvda",
      aggregateTokenizedPriceUsd: 133.06,
      nowSec: now,
      derivatives: [
        {
          market: "Binance (Futures)",
          symbol: "NVDAUSDT",
          price: "133.20",
          index: 133.59,
          open_interest: 224_764_711,
          volume_24h: 1_592_196_009,
          last_traded_at: now - 30,
        },
        {
          market: "Hyperliquid (Futures)",
          symbol: "XYZ:NVDA-USD",
          price: "133.25",
          index: 133.44,
          open_interest: 145_905_529,
          volume_24h: 459_448_649,
          last_traded_at: now - 45,
        },
        {
          market: "Phoenix (Solana)",
          symbol: "NVDA-PERP",
          price: "132.90",
          index: 133.0,
          open_interest: 1_300_000,
          volume_24h: 15_000_000,
          last_traded_at: now - 20,
        },
        {
          // Fake-OI trap: $2.07 OI next to $1.13M volume
          market: "GMX V2 (Solana)",
          symbol: "NVDA/USD",
          price: "120.00",
          index: 133.0,
          open_interest: 2.07,
          volume_24h: 1_130_000,
          last_traded_at: now - 10,
        },
      ],
      tokens: [
        {
          id: "nvidia-xstock",
          symbol: "nvdax",
          name: "NVIDIA xStock",
          platforms: {
            solana: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
            ethereum: "0xc845b2894dbddd03858fd2d643b4ef725fe0849d",
          },
          issuer_details: { id: "xstocks", name: "Backed / xStocks" },
        },
        {
          id: "nvidia-backpack",
          symbol: "nvda",
          name: "NVIDIA Backpack",
          platforms: {
            solana: "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv",
          },
          issuer_details: { id: "backpack", name: "Backpack Securities" },
        },
        {
          id: "nvidia-securitize",
          symbol: "nvda",
          name: "NVIDIA Securitize",
          platforms: {
            solana: "6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3",
          },
          issuer_details: { id: "securitize", name: "Securitize" },
        },
      ],
      onchainByMint: {
        Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh: {
          mint: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
          priceUsd: 132.95,
          liquidityUsd: 4_200_000,
          volume24hUsd: 8_100_000,
          topPoolDex: "raydium",
          topPoolName: "NVDAx / USDC",
          topPoolAddress: "pool1",
          priceChange24hPct: -7.5,
          source: "coingecko_onchain",
        },
        NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv: {
          mint: "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv",
          priceUsd: 133.4,
          liquidityUsd: 2_500_000,
          volume24hUsd: 5_000_000,
          topPoolDex: "meteora",
          topPoolName: "NVDA / USDC",
          topPoolAddress: "pool2",
          priceChange24hPct: -7.3,
          source: "coingecko_onchain",
        },
        "6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3": {
          mint: "6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3",
          priceUsd: 131.0,
          liquidityUsd: 4_000, // Thin pool trap
          volume24hUsd: 800,
          topPoolDex: "orca",
          topPoolName: "NVDA / USDC",
          topPoolAddress: "pool3",
          priceChange24hPct: -8.1,
          source: "coingecko_onchain",
        },
      },
    });

    // GMX $120 trap excluded from consensus
    expect(res.trapVenueCount).toBe(1);
    expect(res.consensusMarkUsd).toBeGreaterThan(133.1);
    expect(res.consensusMarkUsd).toBeLessThan(133.3);
    // Symbol collision detected on `nvda`
    expect(res.symbolCollisions).toHaveLength(1);
    expect(res.symbolCollisions[0].symbol).toBe("nvda");
    expect(res.symbolCollisions[0].count).toBe(2);
    // Best Solana mint should be deep cheap xStocks, NOT the thin $4k pool at $131
    expect(res.bestSolanaMint?.symbol).toBe("NVDAX");
    expect(res.bestSolanaMint?.verdict).toBe("BEST_MINT");
    expect(res.bestSolanaMint?.bpsVsConsensus).toBeLessThan(0);
    // Recomputed basis for Binance: (133.20 - 133.59) / 133.59 * 10000 ~= -29.2 bps
    const binance = res.venues.find((v) => v.market.includes("Binance"));
    expect(binance?.recomputedBasisBps).toBeCloseTo(-29.2, 0);
  });

  it("handles helper edge cases cleanly", () => {
    expect(computeTrimmedWeightedMark([])).toBeNull();
    expect(estimateSlippageBps(1_000_000, 1000)).toBe(10);
    expect(detectSymbolCollisions([])).toEqual([]);
  });

  it("resolves shared X/Telegram tweets with $cashtags and mints", () => {
    const catalog = [
      { id: "nvidia", symbol: "nvda", name: "Nvidia", asset_type: "stock" },
      { id: "gold", symbol: "xau", name: "Gold", asset_type: "commodity" },
    ];
    const r1 = resolveSharedTextToRwa(
      "Whoa $NVDAx trading cheap on Solana weekend gap! Check Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
      catalog
    );
    expect(r1.matchedRwa?.id).toBe("nvidia");
    expect(r1.extractedMint).toBe("Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh");

    const r2 = resolveSharedTextToRwa("Check out $NVDA weekend spread", []);
    expect(r2.matchedRwa?.id).toBe("nvidia");
  });

  it("classifies 23/5 TradFi market session phases accurately", () => {
    // Saturday noon ET -> WEEKEND_GAP
    const sat = getMarketSessionStatus(new Date("2026-12-05T17:00:00Z"));
    expect(sat.phase).toBe("WEEKEND_GAP");
    // Monday 15:00 UTC = 10:00 ET -> US_REGULAR
    const mon = getMarketSessionStatus(new Date("2026-12-07T15:00:00Z"));
    expect(mon.phase).toBe("US_REGULAR");
    // Monday 01:30 UTC (Sunday 20:30 ET) -> WEEKEND_GAP (opens 21:00 ET)
    const sun2030 = getMarketSessionStatus(new Date("2026-12-07T01:30:00Z"));
    expect(sun2030.phase).toBe("WEEKEND_GAP");
    // Monday 02:30 UTC (Sunday 21:30 ET) -> EXTENDED_23_5
    const sun2130 = getMarketSessionStatus(new Date("2026-12-07T02:30:00Z"));
    expect(sun2130.phase).toBe("EXTENDED_23_5");
  });

  it("excludes unit-scale mismatched tokens (e.g. 1g VNXAU vs 1oz Gold) from BEST_MINT", () => {
    const now = Math.floor(Date.now() / 1000);
    const result = reconcileRwaMarket({
      rwaName: "Gold",
      rwaSymbol: "XAU",
      aggregateTokenizedPriceUsd: 3785,
      derivatives: [
        {
          market: "Hyperliquid",
          symbol: "XAU-PERP",
          price: 3785,
          index: 3785,
          open_interest: 12_000_000,
          volume_24h: 30_000_000,
          last_traded_at: now,
        },
      ],
      tokens: [
        {
          id: "vnx-gold",
          symbol: "vnxau",
          name: "VNX Gold (1g)",
          platforms: { solana: "9TPL8droGJ7jThsq4momaoz6uhTcvX2SeMqipoPmNa8R" },
          issuer_details: { id: "vnx", name: "VNX" },
          tokenized_market_data: { current_price: 119.2, total_volume: 450_000 },
        },
        {
          id: "tether-gold-xaut0",
          symbol: "xaut0",
          name: "Tether Gold (1oz)",
          platforms: { solana: "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P" },
          issuer_details: { id: "tether", name: "Tether" },
          tokenized_market_data: { current_price: 3740, total_volume: 1_200_000 },
        },
      ],
      onchainByMint: {
        "9TPL8droGJ7jThsq4momaoz6uhTcvX2SeMqipoPmNa8R": {
          mint: "9TPL8droGJ7jThsq4momaoz6uhTcvX2SeMqipoPmNa8R",
          priceUsd: 119.2,
          liquidityUsd: 800_000,
          volume24hUsd: 450_000,
          topPoolName: "VNXAU/USDC",
          topPoolDex: "orca",
          topPoolAddress: "p1",
          priceChange24hPct: 0,
          source: "coingecko_onchain",
        },
        "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P": {
          mint: "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P",
          priceUsd: 3740,
          liquidityUsd: 500_000,
          volume24hUsd: 1_200_000,
          topPoolName: "XAUT0/USDC",
          topPoolDex: "raydium",
          topPoolAddress: "p2",
          priceChange24hPct: 0,
          source: "coingecko_onchain",
        },
      },
    });

    expect(result.bestSolanaMint?.symbol).toBe("XAUT0");
    const vnx = result.solanaMints.find((m) => m.symbol === "VNXAU");
    expect(vnx?.verdictLabel).toBe("Unit/Scale Mismatch");
  });
});
