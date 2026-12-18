import { getBase58Encoder } from "@solana/kit";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import {
  PublicKey,
  AddressLookupTableAccount,
  ComputeBudgetProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { checkOrder, reasonText, type Book } from "./order.js";
import {
  MEMO_PROGRAM_ID,
  assertTreasuryDestination,
  treasuryTokenAccount,
  revenueMemo,
  TREASURY_REGISTRY,
} from "./treasury.js";

const USDC = TREASURY_REGISTRY.mints.USDC;
const TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const ATA = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const JUP = "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4";
const FEE = 10;
const feeAccount = treasuryTokenAccount("USDC");
export class TradeError extends Error {}
function requireTrade(
  ok: unknown,
  message = "Unexpected route. Request another quote.",
): asserts ok {
  if (!ok) throw new TradeError(message);
}
export const publicKey = z
  .string()
  .regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/)
  .refine((k) => {
    try {
      return new PublicKey(k).toBase58() === k;
    } catch {
      return false;
    }
  });
export const tradeSchema = z
  .object({
    market: z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/),
    mint: publicKey,
    wallet: publicKey.optional(),
    side: z.enum(["buy", "sell"]),
    amount: z
      .string()
      .max(40)
      .regex(/^(0|[1-9]\d*)(\.\d+)?$/),
    slippageBps: z.number().int().min(1).max(200),
    limitBps: z.number().min(0).max(3500),
  })
  .strict();
type Intent = z.infer<typeof tradeSchema>;
export function amountRaw(v: string, decimals: number) {
  const [whole, fraction = ""] = v.split(".");
  requireTrade(
    /^(0|[1-9]\d*)(\.\d+)?$/.test(v) && fraction.length <= decimals,
    "Use a positive decimal with at most " + decimals + " decimal places.",
  );
  const raw = BigInt(whole + fraction.padEnd(decimals, "0"));
  requireTrade(raw > 0n && raw <= 18446744073709551615n, "Amount outside the token range.");
  return raw;
}
export function formatRaw(v: bigint, d: number) {
  const s = v.toString().padStart(d + 1, "0");
  return d ? (s.slice(0, -d) + "." + s.slice(-d)).replace(/\.?0+$/, "") : s;
}
export function safeMinimum(out: bigint, bps: number, threshold: bigint) {
  const floor = (out * BigInt(10000 - bps)) / 10000n;
  requireTrade(floor > 0n && threshold >= floor && threshold <= floor + 1n);
  return floor;
}
type Inner = { programIdIndex: number; accounts: number[]; data: string };
export function simulatedFee(inner: Inner[], key: (index: number) => string | undefined) {
  let total = 0n;
  for (const i of inner) {
    if (key(i.programIdIndex) !== TOKEN) continue;
    const data = Buffer.from(getBase58Encoder().encode(i.data));
    if (data[0] !== 3 && data[0] !== 12) continue;
    const dest = i.accounts[data[0] === 3 ? 1 : 2];
    if (key(dest) === feeAccount) total += data.readBigUInt64LE(1);
  }
  return total;
}
export function routeGuard(
  side: Intent["side"],
  input: number,
  out: number,
  min: number,
  mark: number,
  limit: number,
) {
  const cost = (n: number) =>
    10000 * (side === "buy" ? input / (n * mark) - 1 : 1 - n / (input * mark));
  const worst = cost(min);
  return {
    costBps: cost(out),
    worstBps: worst,
    blocked: !Number.isFinite(worst) || worst > limit + 1e-8,
  };
}
export function verifyRouteBytes(data: Buffer, input: bigint, out: bigint, slippage: number) {
  // Jupiter route_v2. Unknown layouts (including shared routes) require separate review.
  requireTrade(
    data.length >= 34 &&
      data.subarray(0, 8).toString("hex") === "bb64facc31c4af14" &&
      data.readBigUInt64LE(8) === input &&
      data.readBigUInt64LE(16) === out &&
      data.readUInt16LE(24) === slippage &&
      data.readUInt16LE(26) === FEE &&
      data.readUInt16LE(28) === 0,
    "Unsupported Jupiter instruction. Refresh for a different route.",
  );
}
export function verifyBalances(
  spent: bigint,
  received: bigint,
  paid: bigint,
  input: bigint,
  min: bigint,
  expected: bigint,
) {
  requireTrade(
    spent === input && received >= min && paid > 0n && paid === expected,
    "Simulated token or fee changes did not match the order.",
  );
}
async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(
    process.env.SOLANA_MAINNET_RPC_URL || "https://api.mainnet-beta.solana.com",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method, params, id: 1 }),
      signal: AbortSignal.timeout(7000),
    },
  );
  requireTrade(res.ok, "Solana RPC busy. Retry shortly.");
  const data = (await res.json()) as { result?: T };
  requireTrade(data.result != null, "Solana lookup failed. Request another quote.");
  return data.result;
}
type Account = { data: [string, string]; owner: string; lamports: number } | null;
const bytes = (a: Account) => Buffer.from(a?.data[0] ?? "", "base64");
const accounts = async (keys: string[]) =>
  (
    await rpc<{ value: Account[] }>("getMultipleAccounts", [
      keys,
      { encoding: "base64", commitment: "confirmed" },
    ])
  ).value;
function associated(wallet: string, mint: string, program: string) {
  return PublicKey.findProgramAddressSync(
    [wallet, program, mint].map((x) => new PublicKey(x).toBuffer()),
    ATA,
  )[0].toBase58();
}
const ixSchema = z.object({
  programId: publicKey,
  accounts: z.array(
    z.object({ pubkey: publicKey, isSigner: z.boolean(), isWritable: z.boolean() }),
  ),
  data: z.string(),
});
const buildSchema = z.object({
  inputMint: publicKey,
  outputMint: publicKey,
  inAmount: z.string(),
  outAmount: z.string().regex(/^\d+$/),
  otherAmountThreshold: z.string().regex(/^\d+$/),
  swapMode: z.literal("ExactIn"),
  slippageBps: z.number(),
  priceImpactPct: z.string().nullish(),
  routePlan: z
    .array(z.object({ swapInfo: z.object({ label: z.string().max(96).nullish() }) }))
    .min(1),
  setupInstructions: z.array(ixSchema),
  swapInstruction: ixSchema,
  cleanupInstruction: ixSchema.nullish(),
  otherInstructions: z.array(ixSchema).nullish(),
  tipInstruction: ixSchema.nullish(),
  addressesByLookupTableAddress: z.record(z.string(), z.array(z.string())).nullish(),
});
type Build = z.infer<typeof buildSchema>;
function ix(i: z.infer<typeof ixSchema>) {
  return new TransactionInstruction({
    programId: new PublicKey(i.programId),
    keys: i.accounts.map((a) => ({ ...a, pubkey: new PublicKey(a.pubkey) })),
    data: Buffer.from(i.data, "base64"),
  });
}
async function prepare(
  b: Build,
  wallet: string,
  programs: string[],
  input: bigint,
  out: bigint,
  min: bigint,
  buy: boolean,
) {
  assertTreasuryDestination(feeAccount);
  const payerKey = new PublicKey(wallet);
  requireTrade(PublicKey.isOnCurve(payerKey), "A signing wallet is required.");
  const src = associated(wallet, b.inputMint, programs[0]),
    dest = associated(wallet, b.outputMint, programs[1]);
  const swap = b.swapInstruction;
  requireTrade(
    swap.programId === JUP &&
      !b.tipInstruction &&
      !b.cleanupInstruction &&
      !b.otherInstructions?.length,
  );
  const keys = swap.accounts;
  requireTrade(
    [
      wallet,
      src,
      dest,
      b.inputMint,
      b.outputMint,
      ...programs,
      JUP,
      "D8cy77BBepLMngZx6ZukaTff5hCt1HrWyKk3Hnd9oitf",
      JUP,
      feeAccount,
    ].every((v, i) => keys[i]?.pubkey === v) &&
      keys[0].isSigner &&
      keys[10].isWritable &&
      !keys.slice(1).some((a) => a.isSigner),
  );
  verifyRouteBytes(Buffer.from(swap.data, "base64"), input, out, b.slippageBps);
  const setup = b.setupInstructions.map((i) => {
    requireTrade(
      i.programId === ATA.toBase58() &&
        i.data === "AQ==" &&
        i.accounts.length === 6 &&
        [wallet, dest, wallet, b.outputMint, "11111111111111111111111111111111", programs[1]].every(
          (v, n) => i.accounts[n]?.pubkey === v,
        ),
    );
    return ix(i);
  });
  requireTrade(setup.length <= 1);
  const tables = Object.keys(b.addressesByLookupTableAddress ?? {});
  requireTrade(tables.length <= 8);
  const addresses = [src, dest, feeAccount, wallet];
  const [before, { value: block }] = await Promise.all([
    accounts([...addresses, ...tables]),
    rpc<{ value: { blockhash: string; lastValidBlockHeight: number } }>("getLatestBlockhash", [
      { commitment: "confirmed" },
    ]),
  ]);
  const balance = (a: Account, mint: string, owner: string, program: string) => {
    const raw = bytes(a);
    requireTrade(
      a?.owner === program &&
        raw.length >= 165 &&
        new PublicKey(raw.subarray(0, 32)).toBase58() === mint &&
        new PublicKey(raw.subarray(32, 64)).toBase58() === owner,
      "Unexpected token account.",
    );
    return raw.readBigUInt64LE(64);
  };
  requireTrade(
    before[0] && balance(before[0], b.inputMint, wallet, programs[0]) >= input,
    "Insufficient spendable balance in the input token account.",
  );
  requireTrade(before[3] && before[3].lamports > 0, "Fund the wallet with SOL for network fees.");
  const lookup = tables.map((key, i) => {
    const a = before[i + 4];
    requireTrade(a?.owner === "AddressLookupTab1e1111111111111111111111111");
    return new AddressLookupTableAccount({
      key: new PublicKey(key),
      state: AddressLookupTableAccount.deserialize(bytes(a)),
    });
  });
  const instructions = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1400000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 10000 }),
    ...setup,
    ix(swap),
    new TransactionInstruction({
      programId: new PublicKey(MEMO_PROGRAM_ID),
      keys: [],
      data: Buffer.from(revenueMemo("fairmark", "swap", randomBytes(12).toString("hex"))),
    }),
  ];
  const message = new TransactionMessage({
    payerKey,
    recentBlockhash: block.blockhash,
    instructions,
  }).compileToV0Message(lookup);
  requireTrade(message.header.numRequiredSignatures === 1);
  const tx = new VersionedTransaction(message).serialize();
  requireTrade(tx.length <= 1232, "Route too large. Refresh the quote.");
  const transaction = Buffer.from(tx).toString("base64");
  const [{ value: simulation }, { value: networkFee }] = await Promise.all([
    rpc<{
      value: {
        err: unknown;
        accounts?: Account[];
        innerInstructions?: { instructions: Inner[] }[];
      };
    }>("simulateTransaction", [
      transaction,
      {
        sigVerify: false,
        innerInstructions: true,
        commitment: "confirmed",
        encoding: "base64",
        accounts: { encoding: "base64", addresses },
      },
    ]),
    rpc<{ value: number | null }>("getFeeForMessage", [
      Buffer.from(message.serialize()).toString("base64"),
      { commitment: "confirmed" },
    ]),
  ]);
  const after = simulation.accounts;
  requireTrade(
    !simulation.err && after?.length === 4 && after[3] && before[3] && networkFee != null,
    "Simulation failed. Check balances, SOL for rent, transfer rules and slippage.",
  );
  const spent =
    balance(before[0], b.inputMint, wallet, programs[0]) -
    balance(after[0], b.inputMint, wallet, programs[0]);
  const received =
    balance(after[1], b.outputMint, wallet, programs[1]) -
    (before[1] ? balance(before[1], b.outputMint, wallet, programs[1]) : 0n);
  const fee = (a: Account) => balance(a, USDC, TREASURY_REGISTRY.vaults["0"].address, TOKEN);
  fee(before[2]);
  fee(after[2]);
  const resolved = message.getAccountKeys({ addressLookupTableAccounts: lookup });
  const paid = simulatedFee(
    simulation.innerInstructions?.flatMap((group) => group.instructions) ?? [],
    (index) => resolved.get(index)?.toBase58(),
  );
  verifyBalances(
    spent,
    received,
    paid,
    input,
    min,
    ((buy ? input : received + paid) * BigInt(FEE)) / 10000n,
  );
  const solDebit = before[3].lamports - after[3].lamports;
  requireTrade(solDebit >= networkFee && solDebit <= networkFee + 5000000, "Unexpected SOL debit.");
  return {
    transaction,
    lastValidBlockHeight: block.lastValidBlockHeight,
    networkFee,
    solDebit,
    feeUsdc: formatRaw(paid, 6),
  };
}
export async function executeQuote(intent: Intent, book: Book) {
  const { mint, side, amount, wallet, slippageBps, limitBps } = intent;
  const listing = book.listings.find((l) => l.mint === mint);
  requireTrade(listing && mint !== USDC, "Select the exact listed token mint.");
  const [asset] = await accounts([mint]);
  requireTrade(
    asset &&
      [TOKEN, TOKEN22].includes(asset.owner) &&
      bytes(asset).length >= 82 &&
      bytes(asset)[45] === 1,
    "Mint unavailable.",
  );
  const decimals = bytes(asset)[44];
  requireTrade(decimals <= 18);
  const buy = side === "buy",
    inputMint = buy ? USDC : mint,
    outputMint = buy ? mint : USDC;
  const input = amountRaw(amount, buy ? 6 : decimals);
  assertTreasuryDestination(feeAccount);
  const params = new URLSearchParams({
    inputMint,
    outputMint,
    amount: String(input),
    taker: wallet ?? "11111111111111111111111111111111",
    platformFeeBps: String(FEE),
    feeAccount,
    slippageBps: String(slippageBps),
    maxAccounts: "32",
    wrapAndUnwrapSol: "false",
  });
  const start = Date.now();
  const response = await fetch("https://api.jup.ag/swap/v2/build?" + params, {
    headers: process.env.JUPITER_API_KEY ? { "x-api-key": process.env.JUPITER_API_KEY } : {},
    signal: AbortSignal.timeout(7500),
    redirect: "error",
  });
  requireTrade(
    response.ok,
    response.status === 429
      ? "Jupiter busy. Retry shortly."
      : "No Jupiter route for this amount and mint.",
  );
  const b = buildSchema.parse(await response.json());
  requireTrade(
    b.inputMint === inputMint &&
      b.outputMint === outputMint &&
      b.inAmount === String(input) &&
      b.slippageBps === slippageBps,
  );
  const out = BigInt(b.outAmount),
    min = safeMinimum(out, slippageBps, BigInt(b.otherAmountThreshold));
  requireTrade(out >= min && min > 0n && min >= (out * BigInt(10000 - slippageBps)) / 10000n);
  const expected = formatRaw(out, buy ? decimals : 6),
    minimum = formatRaw(min, buy ? decimals : 6);
  const feeUsdc = formatRaw(buy ? input / 1000n : out / 999n, 6);
  const guard = book.mark
    ? routeGuard(side, +amount, +expected, +minimum, book.mark, limitBps)
    : null;
  const sizeUsd = buy ? +amount : +amount * (book.mark ?? 0);
  const model = checkOrder(book, {
    market: intent.market,
    mint,
    side,
    sizeUsd,
    feeBps: FEE,
    limitBps,
  });
  const warnings: string[] = model.reasons.map((r) => reasonText[r]);
  let blocked = model.decision === "BLOCK" || !guard || guard.blocked;
  if (guard?.blocked) warnings.push("Worst fill exceeds your maximum cost at the reference mark.");
  if (sizeUsd < 1 || sizeUsd > 1e7 || feeUsdc === "0") {
    blocked = true;
    warnings.push("Order value must be between $1 and $10 million.");
  }
  let prepared: Awaited<ReturnType<typeof prepare>> | null = null;
  if (wallet && !blocked) {
    try {
      prepared = await prepare(
        b,
        wallet,
        buy ? [TOKEN, asset.owner] : [asset.owner, TOKEN],
        input,
        out,
        min,
        buy,
      );
    } catch (e) {
      blocked = true;
      warnings.push(
        e instanceof TradeError
          ? e.message
          : "Cannot verify this transaction. Refresh for a new route.",
      );
    }
  }
  const expiresAt = start + 30000;
  requireTrade(Date.now() < expiresAt, "Quote expired. Refresh.");
  return {
    intent,
    symbol: listing.symbol,
    issuer: listing.issuer,
    expected,
    minimum,
    inputMint,
    outputMint,
    route: [...new Set(b.routePlan.map((x) => x.swapInfo.label || "Jupiter"))],
    feeBps: FEE,
    feeUsdc: prepared?.feeUsdc ?? feeUsdc,
    feeAccount,
    guard,
    warnings,
    blocked,
    prepared,
    expiresAt,
    quotedAt: start,
  };
}
export type LiveQuote = Awaited<ReturnType<typeof executeQuote>>;
