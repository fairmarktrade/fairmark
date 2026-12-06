import type {
  SolanaMultiTokenMeta,
  WalletTokenPnl,
} from "./coingecko-onchain.js";

export const NATIVE_SOL_WALLET_ADDRESS = "11111111111111111111111111111111";
export const WRAPPED_SOL_MINT = "So11111111111111111111111111111111111111112";
export const SKR_TOKEN_MINT = "SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3";

export interface WalletBalanceEnriched {
  tokenAddress: string;
  symbol: string;
  name: string;
  network: string;
  balance: number;
  priceUsd: number | null;
  valueUsd: number | null;
  decimals?: number | null;
  tokenType?: string | null;
  coingeckoCoinId?: string | null;
  totalReserveUsd?: number | null;
  imageUrl?: string | null;
  realizedPnlUsd?: number | null;
  unrealizedPnlUsd?: number | null;
  unrealizedPnlPct?: number | null;
}

export interface FilteredWalletBalances {
  balances: WalletBalanceEnriched[];
  hiddenMints: string[];
  hiddenTokenCount: number;
  totalValueUsd: number;
}

const KNOWN_SOLANA_TOKENS: Record<
  string,
  { symbol: string; name: string; coingeckoCoinId: string }
> = {
  [NATIVE_SOL_WALLET_ADDRESS]: { symbol: "SOL", name: "Solana", coingeckoCoinId: "solana" },
  [WRAPPED_SOL_MINT]: { symbol: "SOL", name: "Wrapped SOL", coingeckoCoinId: "solana" },
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
    symbol: "USDC",
    name: "USD Coin",
    coingeckoCoinId: "usd-coin",
  },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: {
    symbol: "USDT",
    name: "Tether USD",
    coingeckoCoinId: "tether",
  },
  SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3: {
    symbol: "SKR",
    name: "Seeker",
    coingeckoCoinId: "seeker",
  },
};

const UNKNOWN_SYMBOLS = new Set(["", "?", "UNKNOWN", "NULL", "UNDEFINED", "N/A"]);
const CORE_SPOOF_TICKERS = new Set(["SOL", "WSOL", "USDC", "USDT"]);
const PHISHING_PATTERN =
  /(https?:\/\/|www\.|\.(com|io|xyz|org|net|app|claim|site)\b|\b(claim|airdrop|voucher|reward|visit)\b)/i;

function toNonNegNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function cleanText(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.trim();
}

export function isUnknownSymbol(symbol: string): boolean {
  const norm = symbol.trim().toUpperCase();
  return UNKNOWN_SYMBOLS.has(norm) || !/[A-Z0-9]/.test(norm);
}

export function parseWalletBalancesPayload(resp: Record<string, unknown>): WalletBalanceEnriched[] {
  const dataObj = (resp as { data?: unknown }).data;
  const nestedBalances =
    dataObj && typeof dataObj === "object" && !Array.isArray(dataObj)
      ? ((dataObj as { attributes?: { balances?: unknown[] } }).attributes?.balances ?? [])
      : [];
  const rawItems =
    Array.isArray(nestedBalances) && nestedBalances.length > 0
      ? (nestedBalances as Array<Record<string, unknown>>)
      : Array.isArray(dataObj)
        ? (dataObj as Array<Record<string, unknown>>)
        : Array.isArray((resp as { balances?: unknown[] }).balances)
          ? (resp as { balances: Array<Record<string, unknown>> }).balances
          : [];

  return rawItems
    .map((item) => {
      const attrs = (item.attributes as Record<string, unknown> | undefined) ?? item;
      const tokenAddress = cleanText(attrs.token_address ?? attrs.address ?? attrs.mint);
      const rawSym = cleanText(attrs.symbol ?? attrs.token_symbol);
      const symbol = rawSym ? rawSym.toUpperCase() : "";
      const name = cleanText(attrs.name ?? attrs.token_name);
      const balance = Number(attrs.balance ?? attrs.amount ?? 0) || 0;
      const priceUsd = toNonNegNumber(attrs.price_usd ?? attrs.price);
      const parsedValue = toNonNegNumber(attrs.value_usd ?? attrs.usd_value);
      const valueUsd =
        parsedValue !== null
          ? parsedValue
          : priceUsd !== null && priceUsd > 0
            ? balance * priceUsd
            : null;
      const decimals = toNonNegNumber(attrs.decimals);
      const tokenType = cleanText(attrs.token_type).toLowerCase() || null;
      const coingeckoCoinId = cleanText(attrs.coingecko_coin_id) || null;
      const totalReserveUsd = toNonNegNumber(attrs.total_reserve_in_usd);
      return {
        tokenAddress,
        symbol,
        name,
        network: cleanText(attrs.network) || "solana",
        balance,
        priceUsd: priceUsd !== null && priceUsd > 0 ? priceUsd : null,
        valueUsd,
        decimals,
        tokenType,
        coingeckoCoinId,
        totalReserveUsd,
      };
    })
    .filter((b) => b.tokenAddress && b.balance > 0)
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
}

export function selectAddressesForTokenMeta(parsed: WalletBalanceEnriched[], limit = 25): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();
  const add = (addr: string) => {
    const norm = addr === NATIVE_SOL_WALLET_ADDRESS ? WRAPPED_SOL_MINT : addr.trim();
    if (norm.length <= 20 || seen.has(norm)) return;
    seen.add(norm);
    ordered.push(norm);
  };

  for (const b of parsed) {
    if (b.tokenAddress === NATIVE_SOL_WALLET_ADDRESS || b.coingeckoCoinId) add(b.tokenAddress);
  }
  for (const b of parsed) {
    if (isUnknownSymbol(b.symbol)) add(b.tokenAddress);
  }
  for (const b of parsed) add(b.tokenAddress);
  return ordered.slice(0, limit);
}

function shouldHideBalance(b: WalletBalanceEnriched, isNative: boolean): boolean {
  if (isNative) return false;
  // Unpriced 0-decimal SPL/Token-2022 collectibles (e.g. SGT or NFTs)
  if (b.decimals === 0 && b.priceUsd === null) return true;
  if (isUnknownSymbol(b.symbol)) return true;
  if (b.priceUsd === null || b.valueUsd === null) return true;
  if (b.valueUsd < 0.01) return true;

  if (!b.coingeckoCoinId) {
    if (PHISHING_PATTERN.test(b.name) || PHISHING_PATTERN.test(b.symbol)) return true;
    if (CORE_SPOOF_TICKERS.has(b.symbol)) return true;
    if (b.totalReserveUsd != null) {
      if (b.totalReserveUsd < 10_000) return true;
      if (b.totalReserveUsd > 0 && b.valueUsd > b.totalReserveUsd * 0.25) return true;
    }
  }
  return false;
}

export function enrichAndFilterWalletBalances(
  parsed: WalletBalanceEnriched[],
  metaByAddress: Record<string, SolanaMultiTokenMeta>,
  pnlByToken: Record<string, WalletTokenPnl>
): FilteredWalletBalances {
  const balances: WalletBalanceEnriched[] = [];
  const hiddenMints: string[] = [];

  for (const raw of parsed) {
    const known = KNOWN_SOLANA_TOKENS[raw.tokenAddress];
    const meta = metaByAddress[raw.tokenAddress];
    const isNative =
      raw.tokenAddress === NATIVE_SOL_WALLET_ADDRESS || raw.tokenType === "native";

    const symbol = (
      (!isUnknownSymbol(raw.symbol) ? raw.symbol : "") ||
      (meta?.symbol && !isUnknownSymbol(meta.symbol) ? meta.symbol.toUpperCase() : "") ||
      known?.symbol ||
      ""
    ).trim();

    const rawName = !isUnknownSymbol(raw.name) ? raw.name : "";
    const metaName = meta?.name && !isUnknownSymbol(meta.name) ? meta.name : "";
    const name = rawName || metaName || known?.name || symbol;
    const coingeckoCoinId =
      raw.coingeckoCoinId ?? meta?.coingeckoCoinId ?? known?.coingeckoCoinId ?? null;
    const priceUsd = raw.priceUsd ?? meta?.priceUsd ?? null;
    const valueUsd =
      raw.valueUsd !== null
        ? raw.valueUsd
        : priceUsd !== null && priceUsd > 0
          ? raw.balance * priceUsd
          : null;

    const candidate: WalletBalanceEnriched = {
      ...raw,
      symbol,
      name,
      coingeckoCoinId,
      priceUsd,
      valueUsd,
      imageUrl: meta?.imageUrl ?? null,
    };

    if (shouldHideBalance(candidate, isNative)) {
      hiddenMints.push(raw.tokenAddress);
      continue;
    }

    const tokenPnl = pnlByToken[raw.tokenAddress];
    balances.push({
      tokenAddress: candidate.tokenAddress,
      symbol: candidate.symbol,
      name: candidate.name,
      network: candidate.network,
      balance: candidate.balance,
      priceUsd: candidate.priceUsd,
      valueUsd: candidate.valueUsd,
      imageUrl: candidate.imageUrl ?? null,
      realizedPnlUsd: tokenPnl?.realizedPnlUsd ?? null,
      unrealizedPnlUsd: tokenPnl?.unrealizedPnlUsd ?? null,
      unrealizedPnlPct: tokenPnl?.unrealizedPnlPct ?? null,
    });
  }

  balances.sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
  const totalValueUsd = balances.reduce((sum, b) => sum + (b.valueUsd ?? 0), 0);

  return {
    balances,
    hiddenMints,
    hiddenTokenCount: hiddenMints.length,
    totalValueUsd,
  };
}

export function mergeStakedSkrBalance(params: {
  balances: WalletBalanceEnriched[];
  skrStakedBalance: number;
  skrUnstakingBalance: number;
  skrMeta?: { priceUsd: number | null; imageUrl: string | null } | null;
}): { balances: WalletBalanceEnriched[]; totalValueUsd: number } {
  const totalStaked =
    Math.round((Math.max(0, params.skrStakedBalance) + Math.max(0, params.skrUnstakingBalance)) * 1_000_000) /
    1_000_000;
  if (totalStaked <= 0) {
    return {
      balances: params.balances,
      totalValueUsd: params.balances.reduce((sum, b) => sum + (b.valueUsd ?? 0), 0),
    };
  }

  const liquidSkr = params.balances.find((b) => b.tokenAddress === SKR_TOKEN_MINT);
  const priceUsd = liquidSkr?.priceUsd ?? params.skrMeta?.priceUsd ?? null;
  const imageUrl = liquidSkr?.imageUrl ?? params.skrMeta?.imageUrl ?? null;
  const valueUsd = priceUsd !== null && priceUsd > 0 ? totalStaked * priceUsd : null;

  const name =
    params.skrStakedBalance > 0 && params.skrUnstakingBalance > 0
      ? "Seeker (Staked + Unstaking)"
      : params.skrStakedBalance > 0
        ? "Seeker (Staked)"
        : "Seeker (Unstaking)";

  const stakedRow: WalletBalanceEnriched = {
    tokenAddress: `${SKR_TOKEN_MINT}:staked`,
    symbol: "SKR",
    name,
    network: "solana",
    balance: totalStaked,
    priceUsd,
    valueUsd,
    imageUrl,
    realizedPnlUsd: null,
    unrealizedPnlUsd: null,
    unrealizedPnlPct: null,
  };

  const merged = [...params.balances, stakedRow].sort(
    (a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1)
  );
  const totalValueUsd = merged.reduce((sum, b) => sum + (b.valueUsd ?? 0), 0);
  return { balances: merged, totalValueUsd };
}

export async function attachStakedSkrToBalances(params: {
  balances: WalletBalanceEnriched[];
  skrStakedBalance: number;
  skrUnstakingBalance: number;
  fetchSkrMeta: () => Promise<{ priceUsd: number | null; imageUrl: string | null } | null>;
}): Promise<{ balances: WalletBalanceEnriched[]; totalValueUsd: number }> {
  const hasStaked = params.skrStakedBalance + params.skrUnstakingBalance > 0;
  const hasLiquid = params.balances.some((b) => b.tokenAddress === SKR_TOKEN_MINT);
  const skrMeta = hasStaked && !hasLiquid ? await params.fetchSkrMeta().catch(() => null) : null;
  return mergeStakedSkrBalance({
    balances: params.balances,
    skrStakedBalance: params.skrStakedBalance,
    skrUnstakingBalance: params.skrUnstakingBalance,
    skrMeta,
  });
}
