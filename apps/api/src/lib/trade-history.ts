import { createHash } from "node:crypto";
import { getBase58Encoder } from "@solana/kit";
import { USDC_MINT } from "./solana.js";
import { MEMO_PROGRAM_ID, parseRevenueMemo, treasuryTokenAccount } from "./treasury.js";

export interface TradeFill {
  signature: string;
  time: number | null;
  status: "confirmed" | "failed" | "pending";
  inputMint: string | null;
  outputMint: string | null;
  input: string | null;
  output: string | null;
  feeSol: number;
  fairmark: boolean;
}

interface TokenBalance {
  accountIndex: number;
  mint: string;
  owner?: string;
  uiTokenAmount: { amount: string; decimals: number };
}

interface Instruction {
  programId: string;
  accounts?: string[];
  data?: string;
  parsed?: unknown;
}

interface ParsedTransaction {
  blockTime: number | null;
  transaction: {
    signatures: string[];
    message: {
      accountKeys: { pubkey: string; signer: boolean; writable: boolean }[];
      instructions: Instruction[];
    };
  };
  meta: {
    err: unknown;
    fee: number;
    innerInstructions?: { index: number; instructions: Instruction[] }[] | null;
    preTokenBalances?: TokenBalance[];
    postTokenBalances?: TokenBalance[];
  } | null;
}

const JUPITER = "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4";
const treasury = treasuryTokenAccount("USDC");
const limit = 10;

// Anchor's first 8 bytes identify the route family. Shared routes insert
// program-owned intermediary accounts. V2 moves token programs after the mints.
const routes = new Map<string, { authority: number; source: number; destination: number }>();
for (const shared of [false, true]) {
  for (const v2 of [false, true]) {
    const authority = Number(shared) + Number(!v2);
    const indices = { authority, source: authority + 1, destination: authority + (shared ? 4 : 2) };
    for (const name of v2
      ? ["route_v2", "exact_out_route_v2"]
      : ["route", "exact_out_route", "route_with_token_ledger"]) {
      const instruction = (shared ? "shared_accounts_" : "") + name;
      const discriminator = createHash("sha256")
        .update("global:" + instruction)
        .digest("hex")
        .slice(0, 16);
      routes.set(discriminator, indices);
    }
  }
}

function walletRoute(ix: Instruction, wallet: string, index: number) {
  if (ix.programId !== JUPITER || !ix.data || !ix.accounts) return null;
  const bytes = getBase58Encoder().encode(ix.data);
  const layout = routes.get(Buffer.from(bytes.slice(0, 8)).toString("hex"));
  if (!layout || ix.accounts[layout.authority] !== wallet) return null;
  return {
    index,
    source: ix.accounts[layout.source],
    destination: ix.accounts[layout.destination],
    accounts: ix.accounts,
  };
}

function changesBalance(ix: Instruction, accounts: string[]) {
  const parsed = ix.parsed as { type?: string; info?: Record<string, string> } | undefined;
  if (parsed?.type && /^(transfer|mintTo|burn|withdrawWithheldTokens)/.test(parsed.type)) {
    const info = parsed.info ?? {};
    return [info.source, info.destination, info.account].some((key) => accounts.includes(key));
  }
  // Unknown token instructions cannot safely be separated from a swap.
  return (
    (ix.programId === "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" ||
      ix.programId === "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb") &&
    ix.accounts?.some((key) => accounts.includes(key))
  );
}

function hasSwapMemo(ix: Instruction) {
  if (ix.programId !== MEMO_PROGRAM_ID || typeof ix.parsed !== "string") return false;
  const memo = parseRevenueMemo(ix.parsed);
  return memo?.source === "fairmark" && memo.product === "swap";
}

function decimal(amount: bigint, decimals: number) {
  const digits = amount.toString().padStart(decimals + 1, "0");
  if (!decimals) return digits;
  const fraction = digits.slice(-decimals).replace(/0+$/, "");
  return digits.slice(0, -decimals) + (fraction ? "." + fraction : "");
}

const noAmounts = { inputMint: null, outputMint: null, input: null, output: null };

function parseTrade(tx: ParsedTransaction, wallet: string, signature: string): TradeFill | null {
  const { meta, transaction } = tx;
  if (!meta || transaction.signatures[0] !== signature)
    throw new Error("Missing transaction metadata");
  const { instructions, accountKeys } = transaction.message;
  if (!accountKeys.some((key) => key.pubkey === wallet && key.signer)) return null;
  const swaps = instructions
    .map((ix, index) => walletRoute(ix, wallet, index))
    .filter((route) => route !== null);
  if (swaps.length !== 1) return null;
  const route = swaps[0];
  const marked =
    instructions.some(hasSwapMemo) &&
    route.accounts.includes(treasury) &&
    accountKeys.some((key) => key.pubkey === treasury && key.writable);
  const base = { signature, time: tx.blockTime, feeSol: meta.fee / 1e9 };
  const pre = meta.preTokenBalances ?? [];
  const post = meta.postTokenBalances ?? [];
  if (meta.err != null) {
    // Failed instructions roll back all balance changes. Only record an
    // attempt when the signed route itself identifies FairMark and USDC.
    const usdc =
      route.accounts.includes(USDC_MINT) ||
      pre.some(
        (b) =>
          b.owner === wallet &&
          b.mint === USDC_MINT &&
          accountKeys[b.accountIndex]?.pubkey === route.source,
      );
    return marked && usdc ? { ...base, ...noAmounts, status: "failed", fairmark: true } : null;
  }
  if (!meta.preTokenBalances || !meta.postTokenBalances) throw new Error("Missing token balances");
  const legs = [route.source, route.destination];
  if (
    instructions.some((ix, index) => index !== route.index && changesBalance(ix, legs)) ||
    meta.innerInstructions?.some(
      (group) =>
        group.index !== route.index && group.instructions.some((ix) => changesBalance(ix, legs)),
    )
  )
    return null;
  const amounts = new Map<string, { mint: string; decimals: number; change: bigint }>();
  let feeChange = 0n;
  // jsonParsed accountKeys includes lookup-table addresses at their resolved
  // indices. A new destination or closed source only appears on one side.
  for (const [balances, sign] of [
    [pre, -1n],
    [post, 1n],
  ] as const) {
    for (const balance of balances) {
      const { mint, uiTokenAmount, accountIndex, owner } = balance;
      const key = accountKeys[accountIndex]?.pubkey;
      if (!key) return null;
      const delta = sign * BigInt(uiTokenAmount.amount);
      if (key === treasury && mint === USDC_MINT) feeChange += delta;
      if (!legs.includes(key)) continue;
      if (owner !== wallet) return null;
      const amount = amounts.get(key) ?? { mint, decimals: uiTokenAmount.decimals, change: 0n };
      if (amount.mint !== mint || amount.decimals !== uiTokenAmount.decimals) return null;
      amount.change += delta;
      amounts.set(key, amount);
    }
  }
  const input = amounts.get(route.source);
  const output = amounts.get(route.destination);
  if (!input || !output || input.change >= 0n || output.change <= 0n || input.mint === output.mint)
    return null;
  if (input.mint !== USDC_MINT && output.mint !== USDC_MINT) return null;
  return {
    ...base,
    status: "confirmed",
    inputMint: input.mint,
    outputMint: output.mint,
    input: decimal(-input.change, input.decimals),
    output: decimal(output.change, output.decimals),
    fairmark: marked && feeChange > 0n,
  };
}

async function rpc<T>(method: string, params: unknown[], signal: AbortSignal): Promise<T> {
  const url = process.env.SOLANA_MAINNET_RPC_URL || "https://api.mainnet-beta.solana.com";
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal,
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error("History RPC unavailable");
  const payload = (await response.json()) as { result?: T; error?: unknown };
  if (payload.error || payload.result === undefined) throw new Error("History RPC failed");
  return payload.result;
}

export async function tradeHistory(
  wallet: string,
  signature?: string,
  before?: string,
): Promise<{ rows: TradeFill[]; scanned: number; partial: boolean; nextBefore?: string }> {
  const signal = AbortSignal.timeout(6500);
  const signatures = signature
    ? [{ signature }]
    : await rpc<{ signature: string }[]>(
        "getSignaturesForAddress",
        [wallet, { limit, commitment: "confirmed", before }],
        signal,
      );
  const rows: TradeFill[] = [];
  let partial = false;
  let scanned = 0;
  async function read(id: string): Promise<TradeFill | null> {
    const tx = await rpc<ParsedTransaction | null>(
      "getTransaction",
      [id, { encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 0 }],
      signal,
    );
    if (tx) return parseTrade(tx, wallet, id);
    if (!signature) {
      partial = true;
      return null;
    }
    return {
      ...noAmounts,
      signature: id,
      time: null,
      status: "pending",
      feeSol: 0,
      fairmark: false,
    };
  }
  // Limit provider load and keep newest-first order even when reads finish out of order.
  const recent = signatures.slice(0, limit);
  for (let i = 0; i < recent.length; i += 2) {
    if (signal.aborted) {
      partial = true;
      break;
    }
    const batch = recent.slice(i, i + 2);
    const results = await Promise.allSettled(batch.map((item) => read(item.signature)));
    scanned += results.length;
    for (const result of results) {
      if (result.status === "rejected") {
        if (signature) throw result.reason;
        partial = true;
      } else if (result.value) rows.push(result.value);
    }
  }
  if (!signature && scanned > 0 && (scanned < recent.length || recent.length === limit)) {
    return { rows, scanned, partial, nextBefore: recent[scanned - 1].signature };
  }
  return { rows, scanned, partial };
}
