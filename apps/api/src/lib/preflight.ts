import type { RankedSolanaMint } from "./consensus.js";
import { estimateSlippageBps } from "./consensus.js";

/** Minimum mint fields needed to answer "should I buy this, at this size, right now?". */
export type PreflightMint = Pick<
  RankedSolanaMint,
  | "symbol"
  | "solanaMint"
  | "issuerName"
  | "priceUsd"
  | "bpsVsConsensus"
  | "liquidityUsd"
  | "symbolCollision"
>;

export interface PreflightInput {
  consensusMarkUsd: number;
  solanaMints: readonly PreflightMint[];
}

export type PreflightDecision = "ALLOW" | "WARN" | "BLOCK";

export interface PreflightQuote {
  symbol: string;
  solanaMint: string;
  issuerName: string;
  priceUsd: number;
  bpsVsConsensus: number | null;
  slippageBps: number | null;
  netEdgeBps: number | null;
  liquidityUsd: number | null;
  impactPctOfLiquidity: number | null;
  decision: PreflightDecision;
  reasons: string[];
}

export interface PreflightResult {
  sizeUsd: number;
  decision: PreflightDecision;
  recommended: PreflightQuote | null;
  alternatives: PreflightQuote[];
  consensusMarkUsd: number;
  summary: string;
}

/** Impact above this share of pool liquidity is treated as unfillable at a fair price. */
const IMPACT_BLOCK_PCT = 0.05;
const IMPACT_WARN_PCT = 0.01;
/** Matches the engine's unit/scale mismatch guard (1g gold vs 1oz gold). */
const UNIT_MISMATCH_BPS = 3500;

const round1 = (n: number) => Math.round(n * 10) / 10;

function evaluate(mint: PreflightMint, sizeUsd: number): PreflightQuote {
  const impactPct =
    mint.liquidityUsd !== null && mint.liquidityUsd > 0 ? sizeUsd / mint.liquidityUsd : null;
  const slippageBps = estimateSlippageBps(mint.liquidityUsd, sizeUsd);
  const netEdgeBps =
    mint.bpsVsConsensus !== null && slippageBps !== null
      ? round1(-mint.bpsVsConsensus - slippageBps)
      : null;

  const reasons: string[] = [];
  let decision: PreflightDecision = "ALLOW";

  const escalate = (next: PreflightDecision, reason: string) => {
    reasons.push(reason);
    if (next === "BLOCK" || (next === "WARN" && decision === "ALLOW")) decision = next;
  };

  if (mint.bpsVsConsensus !== null && Math.abs(mint.bpsVsConsensus) > UNIT_MISMATCH_BPS) {
    escalate("BLOCK", "Unit or scale mismatch versus consensus mark");
  }
  if (impactPct === null) {
    escalate("WARN", "Pool depth unknown, impact cannot be verified");
  } else if (impactPct >= IMPACT_BLOCK_PCT) {
    escalate("BLOCK", `Order is ${(impactPct * 100).toFixed(1)}% of pool depth`);
  } else if (impactPct >= IMPACT_WARN_PCT) {
    escalate("WARN", `Order is ${(impactPct * 100).toFixed(1)}% of pool depth`);
  }
  if (netEdgeBps !== null && netEdgeBps < 0) {
    escalate("WARN", `Costs ${Math.abs(netEdgeBps).toFixed(0)} bps above global consensus`);
  }
  if (mint.symbolCollision) {
    escalate("WARN", "Ticker symbol is shared by several issuers");
  }
  if (reasons.length === 0) {
    reasons.push("Priced within consensus at this size");
  }

  return {
    symbol: mint.symbol,
    solanaMint: mint.solanaMint,
    issuerName: mint.issuerName,
    priceUsd: mint.priceUsd as number,
    bpsVsConsensus: mint.bpsVsConsensus,
    slippageBps,
    netEdgeBps,
    liquidityUsd: mint.liquidityUsd,
    impactPctOfLiquidity: impactPct === null ? null : Math.round(impactPct * 10_000) / 100,
    decision,
    reasons,
  };
}

const byEdge = (a: PreflightQuote, b: PreflightQuote) =>
  (b.netEdgeBps ?? -9999) - (a.netEdgeBps ?? -9999) ||
  (b.liquidityUsd ?? 0) - (a.liquidityUsd ?? 0);

/**
 * Turns a reconciliation into a decision for a specific order size.
 * The engine ranks mints at a fixed $1,000 reference notional; this re-prices the
 * same candidates at the notional the trader is actually about to commit.
 */
export function buildPreflight(
  input: PreflightInput,
  params: { sizeUsd: number; mint?: string | null },
): PreflightResult {
  const sizeUsd = params.sizeUsd;
  const wanted = params.mint?.trim().toLowerCase() ?? null;
  const priced = input.solanaMints.filter((m) => m.priceUsd !== null);
  const quotes = priced.map((m) => evaluate(m, sizeUsd)).sort(byEdge);

  const pinned = wanted
    ? quotes.find((q) => q.solanaMint.toLowerCase() === wanted || q.symbol.toLowerCase() === wanted)
    : undefined;
  const recommended = pinned ?? quotes[0] ?? null;
  const alternatives = quotes.filter((q) => q !== recommended).slice(0, 2);

  if (!recommended) {
    return {
      sizeUsd,
      decision: "BLOCK",
      recommended: null,
      alternatives: [],
      consensusMarkUsd: input.consensusMarkUsd,
      summary: `No Solana mint carries a live quote at $${sizeUsd.toLocaleString()}`,
    };
  }

  const edge = recommended.netEdgeBps;
  const edgeText =
    edge === null
      ? "edge unverified"
      : edge >= 0
        ? `${edge.toFixed(0)} bps below consensus`
        : `${Math.abs(edge).toFixed(0)} bps above consensus`;
  return {
    sizeUsd,
    decision: recommended.decision,
    recommended,
    alternatives,
    consensusMarkUsd: input.consensusMarkUsd,
    summary: `$${sizeUsd.toLocaleString()} ${recommended.symbol} → ${edgeText} — ${recommended.decision}`,
  };
}
