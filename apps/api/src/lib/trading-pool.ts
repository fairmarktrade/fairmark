export interface TradingPool {
  priceUsd: number;
  liquidityUsd: number;
  dex: string;
  address: string;
  name: string;
}

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function positiveFiniteNumber(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim().length === 0) return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function relationshipId(relationships: UnknownRecord, name: string): string | null {
  const relationship = asRecord(relationships[name]);
  const data = asRecord(relationship?.data);
  return nonEmptyString(data?.id);
}

/**
 * Parses only CoinGecko's first-ranked Solana token pool. The mint must match exactly on
 * one pool side so the selected price belongs to the traded token.
 */
export function parseTradingPool(payload: unknown, mint: string): TradingPool | null {
  if (mint.length === 0) return null;

  const response = asRecord(payload);
  const pools = response?.data;
  if (!Array.isArray(pools) || pools.length === 0) return null;

  const pool = asRecord(pools[0]);
  const attributes = asRecord(pool?.attributes);
  const relationships = asRecord(pool?.relationships);
  if (!attributes || !relationships) return null;

  const expectedTokenId = `solana_${mint}`;
  const isBase = relationshipId(relationships, "base_token") === expectedTokenId;
  const isQuote = relationshipId(relationships, "quote_token") === expectedTokenId;
  if (isBase === isQuote) return null;

  const priceUsd = positiveFiniteNumber(
    attributes[isBase ? "base_token_price_usd" : "quote_token_price_usd"],
  );
  const liquidityUsd = positiveFiniteNumber(attributes.reserve_in_usd);
  const name = nonEmptyString(attributes.name);
  const address = nonEmptyString(attributes.address);
  const dex = relationshipId(relationships, "dex");

  if (priceUsd === null || liquidityUsd === null || !name || !address || !dex) return null;

  return { priceUsd, liquidityUsd, dex, address, name };
}
