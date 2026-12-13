import type { TradingPool } from "./trading-pool.js";
import type { SolanaTokenSecurity } from "./coingecko-onchain.js";

export interface Order {
  market: string;
  side: "buy" | "sell";
  sizeUsd: number;
  limitBps: number;
  feeBps: number;
  mint?: string;
}
export interface Listing {
  mint: string;
  symbol: string;
  issuer: string;
  pool: TradingPool | null;
  collision: boolean;
  security: Pick<SolanaTokenSecurity, "mintAuthorityActive" | "freezeAuthorityActive"> | null;
}
export interface Book {
  mark: number | null;
  venues: number;
  listings: Listing[];
}
export type Decision = "ALLOW" | "WARN" | "BLOCK";
export const reasonText = {
  NO_LISTINGS: "No Solana listing for this market.",
  MINT_UNAVAILABLE: "Select an exact Solana mint listed for this market.",
  NO_REFERENCE: "Fewer than two recent qualifying perpetual markets.",
  NO_POOL: "No matched pool price and depth available.",
  UNIT_GAP: "Price gap exceeds 35%. Check units and redemption terms.",
  DEPTH_LIMIT: "Order reaches 5% of pool liquidity.",
  DEPTH_WARNING: "Order reaches 1% of pool liquidity.",
  COST_LIMIT: "Estimated cost exceeds your limit.",
  SYMBOL_SHARED: "Multiple issuers share this ticker.",
  FREEZE_AUTHORITY: "Freeze authority is active.",
  MINT_AUTHORITY: "Mint authority is active.",
  UNKNOWN_AUTHORITY: "Authority checks are incomplete.",
} as const;
type Reason = keyof typeof reasonText;
export interface Comparison {
  mint: string;
  symbol: string;
  decision: Decision;
  reasons: Reason[];
  costBps: number | null;
  costUsd: number | null;
  feeUsd: number | null;
  impactUsd: number | null;
  gapUsd: number | null;
}

const round = (v: number) => Math.round(v * 100) / 100;
function compare(listing: Listing, book: Book, order: Order): Comparison {
  const { mint, symbol, pool, security } = listing;
  const { sizeUsd, feeBps, side, limitBps } = order;
  const block = (reason: Reason): Comparison => ({
    mint,
    symbol,
    decision: "BLOCK",
    reasons: [reason],
    costBps: null,
    costUsd: null,
    feeUsd: null,
    impactUsd: null,
    gapUsd: null,
  });
  const mark = book.mark;
  if (!mark || mark <= 0 || book.venues < 2) return block("NO_REFERENCE");
  if (!pool || !(pool.liquidityUsd > 0 && pool.priceUsd > 0)) return block("NO_POOL");
  if (Math.abs(pool.priceUsd - mark) > 0.35 * mark) return block("UNIT_GAP");

  // Fixed output on buys, fixed input on sells. Both use the same token quantity.
  const spot = sizeUsd * (pool.priceUsd / mark);
  const fraction = spot / pool.liquidityUsd;
  if (fraction >= 0.05) return block("DEPTH_LIMIT");
  const sign = side === "buy" ? 1 : -1;
  const gross = spot / (1 - sign * 2 * fraction);
  const fee = (gross * feeBps) / 10_000;
  const cost = sign * (gross - sizeUsd) + fee;
  const bps = (cost / sizeUsd) * 10_000;
  const reasons: Reason[] = [];
  if (bps > limitBps + 1e-9) reasons.push("COST_LIMIT");
  if (fraction >= 0.01) reasons.push("DEPTH_WARNING");
  if (listing.collision) reasons.push("SYMBOL_SHARED");
  if (security?.freezeAuthorityActive) reasons.push("FREEZE_AUTHORITY");
  if (security?.mintAuthorityActive) reasons.push("MINT_AUTHORITY");
  if (security?.mintAuthorityActive == null || security.freezeAuthorityActive == null)
    reasons.push("UNKNOWN_AUTHORITY");
  return {
    mint,
    symbol,
    reasons,
    decision: reasons.includes("COST_LIMIT") ? "BLOCK" : reasons.length ? "WARN" : "ALLOW",
    costBps: round(bps),
    costUsd: round(cost),
    feeUsd: round(fee),
    impactUsd: round(sign * (gross - spot)),
    gapUsd: round(sign * (spot - sizeUsd)),
  };
}

function atSize(book: Book, order: Order) {
  // If every pool fails, explain the depth constraint on the largest measured pool first.
  const blockedDepth = (c: Comparison) =>
    c.reasons.includes("DEPTH_LIMIT")
      ? (book.listings.find((l) => l.mint === c.mint)?.pool?.liquidityUsd ?? 0)
      : 0;
  const comparisons = book.listings
    .map((l) => compare(l, book, order))
    .sort(
      (a, b) =>
        Number(a.decision === "BLOCK") - Number(b.decision === "BLOCK") ||
        (a.costBps ?? Infinity) - (b.costBps ?? Infinity) ||
        blockedDepth(b) - blockedDepth(a) ||
        a.mint.localeCompare(b.mint),
    );
  const pin = order.mint || order.side === "sell";
  const selected = (pin ? comparisons.find((c) => c.mint === order.mint) : comparisons[0]) ?? null;
  const reasons: Reason[] = selected?.reasons ?? [pin ? "MINT_UNAVAILABLE" : "NO_LISTINGS"];
  return { selected, comparisons, decision: selected?.decision ?? "BLOCK", reasons };
}

export function checkOrder(book: Book, order: Order) {
  const current = atSize(book, order);
  const ladder = [order.sizeUsd / 2, order.sizeUsd, order.sizeUsd * 2]
    .filter((s) => s >= 1 && s <= 10_000_000)
    .map((sizeUsd) => {
      const result = sizeUsd === order.sizeUsd ? current : atSize(book, { ...order, sizeUsd });
      return {
        sizeUsd,
        decision: result.decision,
        mint: result.selected?.mint ?? null,
        symbol: result.selected?.symbol ?? null,
        costBps: result.selected?.costBps ?? null,
        costUsd: result.selected?.costUsd ?? null,
      };
    });
  return { order, ...current, ladder };
}
export type OrderResult = ReturnType<typeof checkOrder>;
