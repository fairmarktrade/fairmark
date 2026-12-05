import type { SolanaTokenSecurity } from "./coingecko-onchain.js";

export interface RawDerivativeRow {
  market: string;
  symbol: string;
  exchange_id?: string;
  price: string | number;
  index?: number | null;
  spread?: number | null;
  open_interest?: number | null;
  volume_24h?: number | null;
  last_traded_at?: number | null;
  price_percentage_change_24h?: number | null;
}

export interface RawRwaToken {
  id: string;
  symbol: string;
  name: string;
  platforms?: Record<string, string>;
  issuer_details?: {
    id?: string;
    name?: string;
  };
  tokenized_market_data?: {
    current_price?: number | null;
    market_cap?: number | null;
    total_volume?: number | null;
    price_change_percentage_24h?: number | null;
  } | null;
}

export interface OnchainMintMetrics {
  mint: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  topPoolName: string | null;
  topPoolDex: string | null;
  topPoolAddress: string | null;
  priceChange24hPct: number | null;
  source: "coingecko_onchain" | "coingecko_rwa" | "jupiter_quote";
}

export interface NormalizedVenue {
  market: string;
  exchangeId: string;
  symbol: string;
  price: number;
  index: number | null;
  recomputedBasisBps: number | null;
  openInterestUsd: number;
  volume24hUsd: number;
  deviationBps: number;
  stale: boolean;
  fakeLiquidityTrap: boolean;
  trapReason: string | null;
  lastTradedAt: number | null;
}

export type MintVerdict =
  | "BEST_MINT"
  | "LIQUID"
  | "THIN_DEPTH"
  | "UNPRICED"
  | "COLLISION_RISK";

export interface RankedSolanaMint {
  tokenId: string;
  symbol: string;
  name: string;
  issuerId: string;
  issuerName: string;
  solanaMint: string;
  chainCount: number;
  priceUsd: number | null;
  bpsVsConsensus: number | null;
  estimatedSlippageBps: number | null;
  netEdgeBps: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  topPoolDex: string | null;
  topPoolName: string | null;
  symbolCollision: boolean;
  verdict: MintVerdict;
  verdictLabel: string;
  priceSource: OnchainMintMetrics["source"] | "fallback_aggregate";
  security?: SolanaTokenSecurity | null;
}

export interface SymbolCollisionSummary {
  symbol: string;
  count: number;
  issuers: string[];
}

export interface ConsensusReconciliation {
  consensusMarkUsd: number;
  consensusMethod: "oi_weighted_trimmed_median" | "rwa_aggregate_fallback";
  dispersionPct: number;
  minHealthyVenueUsd: number | null;
  maxHealthyVenueUsd: number | null;
  healthyVenueCount: number;
  totalVenueCount: number;
  trapVenueCount: number;
  venues: NormalizedVenue[];
  trapVenues: NormalizedVenue[];
  solanaMints: RankedSolanaMint[];
  bestSolanaMint: RankedSolanaMint | null;
  totalIssuerTokenCount: number;
  solanaMintCount: number;
  symbolCollisions: SymbolCollisionSummary[];
  headlineStat: string;
}

const STALE_SEC_THRESHOLD = 24 * 3600;
const REFERENCE_TRADE_USD = 1000;

export function parseNumeric(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function computeTrimmedWeightedMark(
  rows: Array<{ price: number; weight: number }>
): number | null {
  if (rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => a.price - b.price);

  // Trim extreme 10% tails when >= 5 venues to resist stale/rogue prints
  const trim = sorted.length >= 5 ? Math.floor(sorted.length * 0.1) : 0;
  const core = sorted.slice(trim, sorted.length - trim);

  const totalWeight = core.reduce((acc, r) => acc + r.weight, 0);
  if (totalWeight <= 0) {
    const mid = Math.floor(core.length / 2);
    return core.length % 2 === 1
      ? core[mid].price
      : (core[mid - 1].price + core[mid].price) / 2;
  }

  // Weighted median is more robust to single giant outlier than weighted mean
  const half = totalWeight / 2;
  let running = 0;
  for (const item of core) {
    running += item.weight;
    if (running >= half) {
      return item.price;
    }
  }
  return core[core.length - 1].price;
}

export function estimateSlippageBps(
  liquidityUsd: number | null,
  tradeUsd = REFERENCE_TRADE_USD
): number | null {
  if (liquidityUsd === null || liquidityUsd <= 0) return null;
  // Constant-product approx: impact ~ trade / (2 * reserveSide) = trade / liquidityUsd
  const rawBps = (tradeUsd / liquidityUsd) * 10_000;
  return Math.round(Math.min(rawBps, 2500) * 10) / 10;
}

export function detectSymbolCollisions(tokens: RawRwaToken[]): SymbolCollisionSummary[] {
  const bySymbol = new Map<string, Set<string>>();
  for (const t of tokens) {
    const sym = (t.symbol || "").trim().toLowerCase();
    if (!sym) continue;
    const issuer = t.issuer_details?.name || t.issuer_details?.id || t.id;
    if (!bySymbol.has(sym)) bySymbol.set(sym, new Set());
    bySymbol.get(sym)!.add(issuer);
  }
  const collisions: SymbolCollisionSummary[] = [];
  for (const [symbol, issuers] of bySymbol.entries()) {
    if (issuers.size >= 2) {
      collisions.push({
        symbol,
        count: issuers.size,
        issuers: Array.from(issuers),
      });
    }
  }
  return collisions.sort((a, b) => b.count - a.count);
}

export function reconcileRwaMarket(params: {
  rwaName: string;
  rwaSymbol: string;
  aggregateTokenizedPriceUsd: number | null;
  derivatives: RawDerivativeRow[];
  tokens: RawRwaToken[];
  onchainByMint: Record<string, OnchainMintMetrics>;
  nowSec?: number;
}): ConsensusReconciliation {
  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);

  // 1. Normalize derivative venues and flag stale / fake-OI traps
  const preVenues = params.derivatives
    .map((d) => {
      const price = parseNumeric(d.price);
      if (!price) return null;
      const index = parseNumeric(d.index ?? null);
      const oi = Math.max(0, Number(d.open_interest ?? 0) || 0);
      const vol = Math.max(0, Number(d.volume_24h ?? 0) || 0);
      const lastTradedAt = d.last_traded_at ?? null;
      const stale =
        lastTradedAt !== null && nowSec - lastTradedAt > STALE_SEC_THRESHOLD;

      let fakeLiquidityTrap = false;
      let trapReason: string | null = null;
      if (oi > 0 && oi < 10_000 && vol > 100_000) {
        fakeLiquidityTrap = true;
        trapReason = `$${oi.toFixed(0)} OI vs $${(vol / 1e6).toFixed(2)}M vol`;
      } else if (oi > 0 && oi < 1_000) {
        fakeLiquidityTrap = true;
        trapReason = `Tiny OI ($${oi.toFixed(2)})`;
      }

      const recomputedBasisBps =
        index !== null ? Math.round(((price - index) / index) * 10_000 * 10) / 10 : null;

      return {
        market: d.market,
        exchangeId: d.exchange_id || d.market.toLowerCase().replace(/\s+/g, "_"),
        symbol: d.symbol,
        price,
        index,
        recomputedBasisBps,
        openInterestUsd: oi,
        volume24hUsd: vol,
        stale,
        fakeLiquidityTrap,
        trapReason,
        lastTradedAt,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  const healthyForConsensus = preVenues.filter(
    (v) => !v.stale && !v.fakeLiquidityTrap && (v.openInterestUsd >= 25_000 || v.volume24hUsd >= 250_000)
  );
  const fallbackVenues = preVenues.filter((v) => !v.stale && !v.fakeLiquidityTrap);
  const consensusInputs =
    healthyForConsensus.length >= 2 ? healthyForConsensus : fallbackVenues;

  const computedMark = computeTrimmedWeightedMark(
    consensusInputs.map((v) => ({
      price: v.price,
      weight: v.openInterestUsd > 0 ? Math.sqrt(v.openInterestUsd) : 1,
    }))
  );

  const consensusMarkUsd =
    computedMark ?? params.aggregateTokenizedPriceUsd ?? 0;
  const consensusMethod: ConsensusReconciliation["consensusMethod"] =
    computedMark !== null ? "oi_weighted_trimmed_median" : "rwa_aggregate_fallback";

  const venues: NormalizedVenue[] = preVenues
    .map((v) => ({
      ...v,
      deviationBps:
        consensusMarkUsd > 0
          ? Math.round(((v.price - consensusMarkUsd) / consensusMarkUsd) * 10_000 * 10) / 10
          : 0,
    }))
    .sort((a, b) => b.openInterestUsd - a.openInterestUsd);

  const healthyPrices = consensusInputs.map((v) => v.price);
  const minHealthyVenueUsd =
    healthyPrices.length > 0 ? Math.min(...healthyPrices) : null;
  const maxHealthyVenueUsd =
    healthyPrices.length > 0 ? Math.max(...healthyPrices) : null;
  const dispersionPct =
    minHealthyVenueUsd !== null &&
    maxHealthyVenueUsd !== null &&
    consensusMarkUsd > 0
      ? Math.round(((maxHealthyVenueUsd - minHealthyVenueUsd) / consensusMarkUsd) * 100 * 100) / 100
      : 0;

  // 2. Collisions across ALL issuers
  const symbolCollisions = detectSymbolCollisions(params.tokens);
  const collidingSet = new Set(symbolCollisions.map((c) => c.symbol));

  // 3. Extract & rank Solana mints
  const solanaRaw = params.tokens.filter(
    (t) => typeof t.platforms?.solana === "string" && t.platforms.solana.trim().length > 20
  );

  const rankedMints: RankedSolanaMint[] = solanaRaw.map((t) => {
    const solanaMint = t.platforms!.solana.trim();
    const metrics = params.onchainByMint[solanaMint];
    const tokenPrice =
      metrics?.priceUsd ??
      parseNumeric(t.tokenized_market_data?.current_price ?? null) ??
      params.aggregateTokenizedPriceUsd;

    const priceSource: RankedSolanaMint["priceSource"] = metrics?.priceUsd
      ? metrics.source
      : parseNumeric(t.tokenized_market_data?.current_price ?? null)
        ? "coingecko_rwa"
        : "fallback_aggregate";

    const liquidityUsd = metrics?.liquidityUsd ?? null;
    const volume24hUsd =
      metrics?.volume24hUsd ??
      parseNumeric(t.tokenized_market_data?.total_volume ?? null);

    const bpsVsConsensus =
      tokenPrice !== null && consensusMarkUsd > 0
        ? Math.round(((tokenPrice - consensusMarkUsd) / consensusMarkUsd) * 10_000 * 10) / 10
        : null;

    const slipBps = estimateSlippageBps(liquidityUsd);
    // Positive netEdgeBps = mint is cheaper than consensus even after estimated 1k slippage
    const netEdgeBps =
      bpsVsConsensus !== null
        ? Math.round((-bpsVsConsensus - (slipBps ?? 15)) * 10) / 10
        : null;

    const symbolCollision = collidingSet.has((t.symbol || "").trim().toLowerCase());

    const unitMismatch = bpsVsConsensus !== null && Math.abs(bpsVsConsensus) > 3500;
    let verdict: MintVerdict = "LIQUID";
    let verdictLabel = "Verified Solana Mint";
    if (tokenPrice === null) {
      verdict = "UNPRICED";
      verdictLabel = "No Live Quote";
    } else if (unitMismatch) {
      verdict = "THIN_DEPTH";
      verdictLabel = "Unit/Scale Mismatch";
    } else if (liquidityUsd !== null && liquidityUsd < 25_000) {
      verdict = "THIN_DEPTH";
      verdictLabel = `Thin Depth ($${Math.round(liquidityUsd).toLocaleString()})`;
    } else if (liquidityUsd === null && (volume24hUsd === null || volume24hUsd < 10_000)) {
      verdict = "THIN_DEPTH";
      verdictLabel = "Unverified Pool Depth";
    }

    return {
      tokenId: t.id,
      symbol: (t.symbol || "").toUpperCase(),
      name: t.name,
      issuerId: t.issuer_details?.id || "unknown",
      issuerName: t.issuer_details?.name || "Unknown Issuer",
      solanaMint,
      chainCount: Object.keys(t.platforms || {}).length,
      priceUsd: tokenPrice,
      bpsVsConsensus,
      estimatedSlippageBps: slipBps,
      netEdgeBps,
      liquidityUsd,
      volume24hUsd,
      topPoolDex: metrics?.topPoolDex ?? null,
      topPoolName: metrics?.topPoolName ?? null,
      symbolCollision,
      verdict,
      verdictLabel,
      priceSource,
    };
  });

  // Sort Solana mints: priced & liquid first, then highest liquidity/net edge
  rankedMints.sort((a, b) => {
    const scoreTier = (m: RankedSolanaMint) => {
      if (m.priceUsd === null) return 0;
      if (m.bpsVsConsensus !== null && Math.abs(m.bpsVsConsensus) > 3500) return 0.5;
      if (m.verdict === "THIN_DEPTH") return 1;
      if (m.liquidityUsd !== null && m.liquidityUsd >= 100_000) return 3;
      return 2;
    };
    const tierDiff = scoreTier(b) - scoreTier(a);
    if (tierDiff !== 0) return tierDiff;
    const edgeA = a.netEdgeBps ?? -9999;
    const edgeB = b.netEdgeBps ?? -9999;
    if (Math.abs(edgeB - edgeA) > 5) return edgeB - edgeA;
    return (b.liquidityUsd ?? b.volume24hUsd ?? 0) - (a.liquidityUsd ?? a.volume24hUsd ?? 0);
  });

  const bestSolanaMint =
    rankedMints.find(
      (m) => m.priceUsd !== null && (m.bpsVsConsensus === null || Math.abs(m.bpsVsConsensus) <= 3500)
    ) ??
    rankedMints.find((m) => m.priceUsd !== null) ??
    null;
  if (bestSolanaMint) {
    bestSolanaMint.verdict = "BEST_MINT";
    bestSolanaMint.verdictLabel =
      bestSolanaMint.bpsVsConsensus !== null && bestSolanaMint.bpsVsConsensus < 0
        ? `Best Liquid Mint (${Math.abs(bestSolanaMint.bpsVsConsensus).toFixed(0)} bps below global)`
        : "Best Liquid Solana Mint";
  }

  const trapVenues = venues.filter((v) => v.fakeLiquidityTrap);
  const trapVenueCount = trapVenues.length;
  const headlineStat =
    consensusInputs.length > 0
      ? `${params.rwaSymbol.toUpperCase()} spans ${dispersionPct.toFixed(2)}% across ${consensusInputs.length} active venues (${solanaRaw.length} Solana mint${solanaRaw.length === 1 ? "" : "s"} of ${params.tokens.length} global)`
      : `${params.rwaSymbol.toUpperCase()} has ${solanaRaw.length} Solana mint${solanaRaw.length === 1 ? "" : "s"} across ${params.tokens.length} global issuers`;

  return {
    consensusMarkUsd: Math.round(consensusMarkUsd * 10_000) / 10_000,
    consensusMethod,
    dispersionPct,
    minHealthyVenueUsd,
    maxHealthyVenueUsd,
    healthyVenueCount: consensusInputs.length,
    totalVenueCount: venues.length,
    trapVenueCount,
    venues: venues.filter((v) => !v.fakeLiquidityTrap).slice(0, 18),
    trapVenues: trapVenues.slice(0, 6),
    solanaMints: rankedMints,
    bestSolanaMint,
    totalIssuerTokenCount: params.tokens.length,
    solanaMintCount: solanaRaw.length,
    symbolCollisions,
    headlineStat,
  };
}
