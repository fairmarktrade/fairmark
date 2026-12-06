import { getPrimarySkrDomain, getSkrDomains } from "@solana-mobile/skr-domain";
import { address, createSolanaRpc } from "@solana/kit";
import { fetchStakedSkrBalance, roundSkrUi } from "./skr-staking.js";

export const SOL_MINT = "So11111111111111111111111111111111111111112";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const SKR_MINT = "SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3";

// Official Seeker Genesis Token (SGT) Token-2022 Group & Mint Authority (Solana Mobile docs)
const SGT_MINT_AUTHORITY = "GT2zuHVaZQYZSyQMgJPLzvkmyztfyXg2NJunqFp4p3A4";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

const JUPITER_BASE = (
  process.env.JUPITER_API_URL || "https://lite-api.jup.ag/swap/v1"
).replace(/\/$/, "");

const MAINNET_RPC =
  process.env.SOLANA_MAINNET_RPC_URL || "https://api.mainnet-beta.solana.com";

export interface JupiterQuoteResult {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct: string;
  slippageBps: number;
  routeLabels: string[];
  rawQuote: Record<string, unknown>;
}

export async function fetchJupiterQuote(params: {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
}): Promise<JupiterQuoteResult> {
  const slippageBps = params.slippageBps ?? 100;
  const url = `${JUPITER_BASE}/quote?inputMint=${encodeURIComponent(params.inputMint)}&outputMint=${encodeURIComponent(params.outputMint)}&amount=${encodeURIComponent(params.amount)}&slippageBps=${slippageBps}`;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Jupiter quote ${res.status}: ${txt.slice(0, 180)}`);
  }
  const raw = (await res.json()) as Record<string, unknown>;
  const routePlan = Array.isArray(raw.routePlan)
    ? (raw.routePlan as Array<{ swapInfo?: { label?: string } }>)
    : [];
  const routeLabels = Array.from(
    new Set(
      routePlan
        .map((r) => r.swapInfo?.label)
        .filter((l): l is string => Boolean(l))
    )
  );
  return {
    inputMint: String(raw.inputMint ?? params.inputMint),
    outputMint: String(raw.outputMint ?? params.outputMint),
    inAmount: String(raw.inAmount ?? params.amount),
    outAmount: String(raw.outAmount ?? "0"),
    priceImpactPct: String(raw.priceImpactPct ?? "0"),
    slippageBps,
    routeLabels,
    rawQuote: raw,
  };
}

export async function buildJupiterSwapTx(params: {
  userPublicKey: string;
  quoteResponse: Record<string, unknown>;
}): Promise<{
  swapTransaction: string;
  lastValidBlockHeight: number;
}> {
  const res = await fetch(`${JUPITER_BASE}/swap`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      quoteResponse: params.quoteResponse,
      userPublicKey: params.userPublicKey,
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports: "auto",
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Jupiter swap build ${res.status}: ${txt.slice(0, 180)}`);
  }
  const data = (await res.json()) as {
    swapTransaction: string;
    lastValidBlockHeight: number;
  };
  return data;
}

/**
 * Estimates live on-chain Solana mint price via 100 USDC Jupiter quote
 * (used as an immediate fallback when CoinGecko Pro onchain pool price isn't
 * available, e.g., before COINGECKO_API_KEY is added or for newly listed mints).
 */
export async function probeSolanaMintViaJupiter(
  mint: string,
  tokenDecimals = 8
): Promise<{ priceUsd: number; routeLabels: string[]; priceImpactPct: number } | null> {
  try {
    // Quote 100 USDC (6 decimals -> 100_000_000) -> mint
    const q = await fetchJupiterQuote({
      inputMint: USDC_MINT,
      outputMint: mint,
      amount: "100000000",
      slippageBps: 150,
    });
    const outRaw = Number(q.outAmount);
    if (!Number.isFinite(outRaw) || outRaw <= 0) return null;
    const tokensReceived = outRaw / 10 ** tokenDecimals;
    if (tokensReceived <= 0) return null;
    const priceUsd = 100 / tokensReceived;
    if (!Number.isFinite(priceUsd) || priceUsd <= 0 || priceUsd > 1_000_000) {
      return null;
    }
    return {
      priceUsd: Math.round(priceUsd * 10_000) / 10_000,
      routeLabels: q.routeLabels,
      priceImpactPct: Number(q.priceImpactPct) || 0,
    };
  } catch {
    return null;
  }
}

export interface SeekerIdentityResult {
  address: string;
  skrDomain: string | null;
  hasSgt: boolean;
  skrBalance: number;
  skrLiquidBalance: number;
  skrStakedBalance: number;
  skrUnstakingBalance: number;
  sgtMints: string[];
}

async function fetchLiquidSkrBalance(walletAddress: string): Promise<number> {
  try {
    // Query by { mint: SKR_MINT } so both classic SPL Token and Token-2022 accounts are detected
    const r = await fetch(MAINNET_RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(4_500),
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTokenAccountsByOwner",
        params: [walletAddress, { mint: SKR_MINT }, { encoding: "jsonParsed" }],
      }),
    });
    if (!r.ok) return 0;
    const json = (await r.json()) as {
      result?: {
        value?: Array<{
          account?: {
            data?: {
              parsed?: { info?: { tokenAmount?: { uiAmount?: number | null; amount?: string; decimals?: number } } };
            };
          };
        }>;
      };
    };
    let total = 0;
    for (const acc of json.result?.value ?? []) {
      const ta = acc.account?.data?.parsed?.info?.tokenAmount;
      if (!ta) continue;
      const amt =
        typeof ta.uiAmount === "number" && Number.isFinite(ta.uiAmount)
          ? ta.uiAmount
          : ta.amount && typeof ta.decimals === "number"
            ? Number(ta.amount) / 10 ** ta.decimals
            : 0;
      if (Number.isFinite(amt) && amt > 0) total += amt;
    }
    return roundSkrUi(total);
  } catch {
    return 0;
  }
}

async function fetchSgtMints(walletAddress: string): Promise<string[]> {
  const sgtMints: string[] = [];
  try {
    const r = await fetch(MAINNET_RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(4_500),
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTokenAccountsByOwner",
        params: [walletAddress, { programId: TOKEN_2022_PROGRAM }, { encoding: "jsonParsed" }],
      }),
    });
    if (!r.ok) return sgtMints;
    const json = (await r.json()) as {
      result?: {
        value?: Array<{
          account?: {
            data?: {
              parsed?: {
                info?: { mint?: string; tokenAmount?: { uiAmount?: number; decimals?: number } };
              };
            };
          };
        }>;
      };
    };
    const nftMints: string[] = [];
    for (const acc of json.result?.value ?? []) {
      const info = acc.account?.data?.parsed?.info;
      if (!info?.mint) continue;
      if (info.tokenAmount?.decimals === 0 && info.tokenAmount?.uiAmount === 1) {
        nftMints.push(info.mint);
      }
    }
    if (nftMints.length === 0) return sgtMints;

    const checkedMints = nftMints.slice(0, 25);
    const mRes = await fetch(MAINNET_RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(4_500),
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "getMultipleAccounts",
        params: [checkedMints, { encoding: "jsonParsed" }],
      }),
    });
    if (!mRes.ok) return sgtMints;
    const mJson = (await mRes.json()) as {
      result?: {
        value?: Array<{ data?: { parsed?: { info?: { mintAuthority?: string } } } } | null>;
      };
    };
    const vals = mJson.result?.value ?? [];
    vals.forEach((v, idx) => {
      if (v?.data?.parsed?.info?.mintAuthority === SGT_MINT_AUTHORITY && checkedMints[idx]) {
        sgtMints.push(checkedMints[idx]);
      }
    });
  } catch {
    // Fail soft
  }
  return sgtMints;
}

export async function lookupSeekerIdentity(walletAddress: string): Promise<SeekerIdentityResult> {
  const rpc = createSolanaRpc(MAINNET_RPC);

  const ownerAddr = address(walletAddress);
  const [skrDomain, sgtMints, skrLiquidBalance, staked] = await Promise.all([
    Promise.race([
      (async (): Promise<string | null> => {
        const primary = await getPrimarySkrDomain(rpc, ownerAddr).catch(() => null);
        const primaryName = primary
          ? typeof primary === "string"
            ? primary
            : ((primary as { domain?: string }).domain ?? null)
          : null;
        if (primaryName) return primaryName;
        const domains = await getSkrDomains(rpc, ownerAddr).catch(() => []);
        const first = Array.isArray(domains) ? domains[0] : null;
        return typeof first === "string" && first.length > 0 ? first : null;
      })(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 4_500)),
    ]),
    fetchSgtMints(walletAddress),
    fetchLiquidSkrBalance(walletAddress),
    fetchStakedSkrBalance(MAINNET_RPC, walletAddress),
  ]);

  const skrStakedBalance = staked.stakedBalance;
  const skrUnstakingBalance = staked.unstakingBalance;
  const skrBalance = roundSkrUi(skrLiquidBalance + skrStakedBalance + skrUnstakingBalance);

  return {
    address: walletAddress,
    skrDomain,
    hasSgt: sgtMints.length > 0,
    skrBalance,
    skrLiquidBalance,
    skrStakedBalance,
    skrUnstakingBalance,
    sgtMints,
  };
}
