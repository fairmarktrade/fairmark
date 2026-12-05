export interface SolanaTokenSecurity {
  gtScore: number | null;
  mintAuthorityActive: boolean | null;
  freezeAuthorityActive: boolean | null;
  holdersCount: number | null;
  top10HolderPct: number | null;
  imageUrl: string | null;
}

export interface WalletTokenPnl {
  realizedPnlUsd: number | null;
  unrealizedPnlUsd: number | null;
  unrealizedPnlPct: number | null;
}

export interface WalletPnlSummary {
  totalRealizedPnlUsd: number | null;
  totalUnrealizedPnlUsd: number | null;
  byToken: Record<string, WalletTokenPnl>;
}

export type OnchainRequester = <T>(path: string, ttlMs: number) => Promise<T>;

export const NATIVE_SOL_WALLET_ADDRESS = "11111111111111111111111111111111";
export const WRAPPED_SOL_MINT = "So11111111111111111111111111111111111111112";

function toSignedNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

function toPositiveNumber(val: unknown): number | null {
  const n = toSignedNumber(val);
  return n !== null && n >= 0 ? n : null;
}

export function parseAuthorityActive(raw: unknown): boolean | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "boolean") return raw;
  const normalized = String(raw).trim().toLowerCase();
  if (!normalized || normalized === "null" || normalized === "none") return null;
  if (
    normalized === "no" ||
    normalized === "false" ||
    normalized === "revoked" ||
    normalized === "disabled"
  ) {
    return false;
  }
  if (normalized === "yes" || normalized === "true" || normalized === "active") {
    return true;
  }
  // A non-empty Solana base58 authority address means the authority is active
  return normalized.length >= 32;
}

export function parseSolanaTokenInfo(payload: unknown): SolanaTokenSecurity | null {
  const root = payload as { data?: { attributes?: Record<string, unknown> } } | null;
  const attrs = root?.data?.attributes;
  if (!attrs || typeof attrs !== "object") return null;

  const gtScore = toPositiveNumber(attrs.gt_score);
  const mintAuthorityActive = parseAuthorityActive(attrs.mint_authority);
  const freezeAuthorityActive = parseAuthorityActive(attrs.freeze_authority);

  const holders = attrs.holders as
    | { count?: unknown; distribution_percentage?: { top_10?: unknown } }
    | undefined;
  const holdersCount = toPositiveNumber(holders?.count);
  const top10HolderPct = toPositiveNumber(holders?.distribution_percentage?.top_10);

  const imageObj = attrs.image as { large?: string; small?: string; thumb?: string } | undefined;
  const rawImg =
    typeof attrs.image_url === "string"
      ? attrs.image_url
      : imageObj?.large ?? imageObj?.small ?? imageObj?.thumb ?? null;
  const imageUrl = rawImg && rawImg !== "missing.png" ? rawImg : null;

  if (
    gtScore === null &&
    mintAuthorityActive === null &&
    freezeAuthorityActive === null &&
    holdersCount === null &&
    imageUrl === null
  ) {
    return null;
  }

  return {
    gtScore: gtScore !== null ? Math.round(gtScore * 10) / 10 : null,
    mintAuthorityActive,
    freezeAuthorityActive,
    holdersCount: holdersCount !== null ? Math.round(holdersCount) : null,
    top10HolderPct: top10HolderPct !== null ? Math.round(top10HolderPct * 10) / 10 : null,
    imageUrl,
  };
}

export function parseSolanaMultiLogos(payload: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  const data = (payload as { data?: Array<{ attributes?: Record<string, unknown> }> } | null)?.data;
  if (!Array.isArray(data)) return out;

  for (const item of data) {
    const attrs = item?.attributes;
    if (!attrs) continue;
    const addr = String(attrs.address ?? "").trim();
    const img = typeof attrs.image_url === "string" ? attrs.image_url.trim() : "";
    if (!addr || !img || img === "missing.png") continue;
    out[addr] = img;
    if (addr === WRAPPED_SOL_MINT) {
      out[NATIVE_SOL_WALLET_ADDRESS] = img;
    }
  }
  return out;
}

export function parseSolanaWalletPnl(payload: unknown): WalletPnlSummary {
  const attrs = (
    payload as { data?: { attributes?: Record<string, unknown> } } | null
  )?.data?.attributes;

  const empty: WalletPnlSummary = {
    totalRealizedPnlUsd: null,
    totalUnrealizedPnlUsd: null,
    byToken: {},
  };
  if (!attrs || typeof attrs !== "object") return empty;

  const networks = Array.isArray(attrs.networks)
    ? (attrs.networks as Array<Record<string, unknown>>)
    : [];
  const solNet = networks.find((n) => String(n.network ?? "").toLowerCase() === "solana");

  const totalRealizedPnlUsd =
    toSignedNumber(solNet?.realized_pnl_usd) ?? toSignedNumber(attrs.total_realized_pnl_usd);
  const totalUnrealizedPnlUsd =
    toSignedNumber(solNet?.unrealized_pnl_usd) ?? toSignedNumber(attrs.total_unrealized_pnl_usd);

  const rawStats = Array.isArray(attrs.token_stats)
    ? (attrs.token_stats as Array<Record<string, unknown>>)
    : Array.isArray(attrs.tokens)
      ? (attrs.tokens as Array<Record<string, unknown>>)
      : [];

  const byToken: Record<string, WalletTokenPnl> = {};
  for (const row of rawStats) {
    const net = String(row.network ?? "solana").toLowerCase();
    if (net && net !== "solana") continue;
    const addr = String(row.address ?? row.token_address ?? row.mint ?? "").trim();
    if (!addr) continue;

    const realizedPnlUsd = toSignedNumber(row.realized_pnl_usd);
    const unrealizedPnlUsd = toSignedNumber(row.unrealized_pnl_usd);
    const explicitPct = toSignedNumber(row.unrealized_pnl_percentage ?? row.unrealized_pnl_pct);
    const totalBuyUsd = toSignedNumber(row.total_buy_usd);
    const derivedPct =
      explicitPct !== null
        ? explicitPct
        : unrealizedPnlUsd !== null && totalBuyUsd !== null && totalBuyUsd > 0
          ? (unrealizedPnlUsd / totalBuyUsd) * 100
          : null;

    const entry: WalletTokenPnl = {
      realizedPnlUsd,
      unrealizedPnlUsd,
      unrealizedPnlPct: derivedPct !== null ? Math.round(derivedPct * 100) / 100 : null,
    };
    byToken[addr] = entry;
    if (addr === WRAPPED_SOL_MINT) byToken[NATIVE_SOL_WALLET_ADDRESS] = entry;
    if (addr === NATIVE_SOL_WALLET_ADDRESS) byToken[WRAPPED_SOL_MINT] = entry;
  }

  return { totalRealizedPnlUsd, totalUnrealizedPnlUsd, byToken };
}

export async function fetchSolanaTokenSecurityMap(
  requester: OnchainRequester,
  mints: string[]
): Promise<Record<string, SolanaTokenSecurity>> {
  const unique = Array.from(new Set(mints.filter((m) => m.length > 20))).slice(0, 4);
  const out: Record<string, SolanaTokenSecurity> = {};
  await Promise.all(
    unique.map(async (mint) => {
      try {
        const raw = await requester<unknown>(
          `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/info`,
          10 * 60_000
        );
        const parsed = parseSolanaTokenInfo(raw);
        if (parsed) out[mint] = parsed;
      } catch {
        // Non-blocking: return partial or empty security metadata
      }
    })
  );
  return out;
}

export async function fetchSolanaTokenLogos(
  requester: OnchainRequester,
  addresses: string[]
): Promise<Record<string, string>> {
  const normalized = Array.from(
    new Set(
      addresses
        .map((a) => (a === NATIVE_SOL_WALLET_ADDRESS ? WRAPPED_SOL_MINT : a.trim()))
        .filter((a) => a.length > 20)
    )
  ).slice(0, 25);
  if (normalized.length === 0) return {};

  try {
    const raw = await requester<unknown>(
      `/onchain/networks/solana/tokens/multi/${encodeURIComponent(normalized.join(","))}`,
      15 * 60_000
    );
    return parseSolanaMultiLogos(raw);
  } catch {
    return {};
  }
}

export interface WalletBalanceEnriched {
  tokenAddress: string;
  symbol: string;
  name: string;
  network: string;
  balance: number;
  priceUsd: number | null;
  valueUsd: number | null;
  imageUrl?: string | null;
  realizedPnlUsd?: number | null;
  unrealizedPnlUsd?: number | null;
  unrealizedPnlPct?: number | null;
}

export function parseWalletBalancesPayload(resp: Record<string, unknown>): WalletBalanceEnriched[] {
  const dataObj = (resp as { data?: unknown }).data;
  const nestedBalances =
    dataObj && typeof dataObj === "object" && !Array.isArray(dataObj)
      ? ((dataObj as { attributes?: { balances?: unknown[] } }).attributes?.balances ?? [])
      : [];
  const rawItems = Array.isArray(nestedBalances) && nestedBalances.length > 0
    ? (nestedBalances as Array<Record<string, unknown>>)
    : Array.isArray(dataObj)
      ? (dataObj as Array<Record<string, unknown>>)
      : Array.isArray((resp as { balances?: unknown[] }).balances)
        ? ((resp as { balances: Array<Record<string, unknown>> }).balances)
        : [];

  return rawItems
    .map((item) => {
      const attrs = (item.attributes as Record<string, unknown> | undefined) ?? item;
      const tokenAddress = String(attrs.token_address ?? attrs.address ?? attrs.mint ?? "");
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
}

export async function fetchSolanaTokenIdentity(
  requester: OnchainRequester,
  mint: string
): Promise<{ symbol: string | null; name: string | null; coingeckoCoinId: string | null } | null> {
  try {
    const raw = await requester<{ data?: { attributes?: Record<string, unknown> } }>(
      `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/info`,
      10 * 60_000
    );
    const attrs = raw?.data?.attributes;
    if (!attrs) return null;
    return {
      symbol: typeof attrs.symbol === "string" ? attrs.symbol : null,
      name: typeof attrs.name === "string" ? attrs.name : null,
      coingeckoCoinId: typeof attrs.coingecko_coin_id === "string" ? attrs.coingecko_coin_id : null,
    };
  } catch {
    return null;
  }
}

export async function fetchSolanaWalletPnl(
  requester: OnchainRequester,
  walletAddress: string
): Promise<WalletPnlSummary> {
  try {
    const raw = await requester<unknown>(
      `/onchain/wallets/${encodeURIComponent(walletAddress)}/pnl?networks=solana`,
      60_000
    );
    return parseSolanaWalletPnl(raw);
  } catch {
    return { totalRealizedPnlUsd: null, totalUnrealizedPnlUsd: null, byToken: {} };
  }
}
