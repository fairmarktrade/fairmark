import type { CoinGeckoClient } from "./coingecko.js";
import { reconcileRwaMarket, type RawDerivativeRow } from "./consensus.js";
import { getMarketSessionStatus } from "./session.js";

// Use at most one recent print per exchange. Keep the higher OI contract.
function reference(rows: RawDerivativeRow[], symbol: string, now: number) {
  const recent = new Map<string, RawDerivativeRow>();
  for (const row of rows) {
    const age = now - Number(row.last_traded_at);
    if (!(age >= 0 && age <= 900 && Number(row.price) > 0 && Number.isFinite(Number(row.price))))
      continue;
    const id = (row.exchange_id || row.market).trim().toLowerCase();
    if (!id) continue;
    const previous = recent.get(id);
    if (!previous || Number(row.open_interest ?? 0) > Number(previous.open_interest ?? 0))
      recent.set(id, row);
  }
  const eligible = [...recent.values()].filter(
    (r) => Number(r.open_interest) >= 25000 || Number(r.volume_24h) >= 250000,
  );
  const rec = reconcileRwaMarket({
    rwaName: symbol,
    rwaSymbol: symbol,
    aggregateTokenizedPriceUsd: null,
    tokens: [],
    onchainByMint: {},
    derivatives: eligible,
    nowSec: now,
  });
  const valid = rec.healthyVenueCount >= 2 && rec.consensusMarkUsd > 0;
  return {
    mark: valid ? rec.consensusMarkUsd : null,
    venues: rec.healthyVenueCount,
    prints: rec.venues,
    excluded: rows.length - rec.healthyVenueCount,
    flags: rec.trapVenues,
  };
}

export const addressPattern = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export async function loadTradingMarket(cg: CoinGeckoClient, id: string, pin?: string) {
  const catalog = await cg.getRwaList();
  if (!catalog.some((item) => item.id === id)) return null;
  const [detail, derivatives, chart] = await Promise.all([
    cg.getRwaDetail(id),
    cg.getRwaDerivatives(id),
    cg.getRwaChart(id, 7, 200),
  ]);
  if (detail.id !== id) throw new Error("Unexpected market");
  const tokens = detail.tokens ?? [];
  const byMint = new Map<string, (typeof tokens)[number]>();
  const issuers = new Map<string, Set<string>>();
  for (const token of tokens) {
    const mint = token.platforms?.solana?.trim();
    if (mint && addressPattern.test(mint)) byMint.set(mint, token);
    const key = token.symbol.toUpperCase();
    if (!issuers.has(key)) issuers.set(key, new Set());
    issuers.get(key)!.add(token.issuer_details?.id || token.issuer_details?.name || token.id);
  }
  const ordered = [...byMint.keys()];
  if (pin && byMint.has(pin)) ordered.unshift(...ordered.splice(ordered.indexOf(pin), 1));
  const mints = ordered.slice(0, 6);
  const otherMints = ordered.slice(6).map((mint) => {
    const token = byMint.get(mint)!;
    return {
      mint,
      symbol: token.symbol.toUpperCase(),
      issuer: token.issuer_details?.name || token.name,
    };
  });
  const [pools, security] = await Promise.all([
    Promise.all(mints.map((mint) => cg.getTradingPool(mint).catch(() => null))),
    cg.getSolanaTokenSecurity(mints),
  ]);
  const listings = mints.map((mint, i) => {
    const token = byMint.get(mint)!;
    const symbol = token.symbol.toUpperCase();
    return {
      mint,
      symbol,
      issuer: token.issuer_details?.name || token.name,
      collision: issuers.get(symbol)!.size > 1,
      pool: pools[i],
      security: Object.hasOwn(security, mint) ? security[mint] : null,
    };
  });
  const symbol = detail.symbol.toUpperCase();
  const data = detail.tokenized_market_data;
  return {
    id,
    symbol,
    name: detail.name,
    type: detail.asset_type,
    session: getMarketSessionStatus(),
    image: typeof detail.image === "string" ? detail.image : (detail.image?.small ?? null),
    ...reference(derivatives, symbol, Math.floor(Date.now() / 1000)),
    listings,
    totalMints: byMint.size,
    otherMints,
    sparkline: chart.filter(([ts, p]) => Number.isFinite(ts) && Number.isFinite(p) && p > 0),
    change: data?.price_change_percentage_24h ?? null,
    volume: data?.total_volume ?? null,
    summaryAt: data?.last_updated ?? null,
  };
}
export type TradingMarket = NonNullable<Awaited<ReturnType<typeof loadTradingMarket>>>;
