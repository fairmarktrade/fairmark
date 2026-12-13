import { getBase58Decoder } from "@solana/kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tradeHistory } from "./trade-history.js";
import { MEMO_PROGRAM_ID, treasuryTokenAccount } from "./treasury.js";
import { SKR_MINT, USDC_MINT } from "./solana.js";

const wallet = "trader";
const treasury = treasuryTokenAccount("USDC");
const jupiter = "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4";
const memo = { programId: MEMO_PROGRAM_ID, parsed: "mk1:fairmark:swap:abc123" };
const route = {
  programId: jupiter,
  data: getBase58Decoder().decode(Uint8Array.of(187, 100, 250, 204, 49, 196, 175, 20)),
  accounts: [
    wallet,
    "usdc-account",
    "skr-account",
    USDC_MINT,
    SKR_MINT,
    "token",
    "token",
    jupiter,
    "event",
    jupiter,
    treasury,
  ],
};

function balance(accountIndex: number, amount: string) {
  const skr = accountIndex === 2;
  return {
    accountIndex,
    owner: accountIndex === 3 ? "vault" : wallet,
    mint: skr ? SKR_MINT : USDC_MINT,
    uiTokenAmount: { amount, decimals: skr ? 9 : 6 },
  };
}

function swap(signature = "tx") {
  return {
    blockTime: 1234,
    transaction: {
      signatures: [signature],
      message: {
        accountKeys: [wallet, "usdc-account", "skr-account", treasury].map((pubkey, i) => ({
          pubkey,
          signer: i === 0,
          writable: true,
          source: i === 3 ? "lookupTable" : "transaction",
        })),
        instructions: [structuredClone(route), { ...memo }],
      },
    },
    meta: {
      fee: 5000,
      err: null as null | object,
      preTokenBalances: [balance(1, "9007199255740993"), balance(3, "1500")],
      postTokenBalances: [
        balance(1, "9007199254740992"),
        balance(2, "3210000000"),
        balance(3, "2200"),
      ],
    },
  };
}

function rpc(...results: unknown[]) {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => {
    const result = results.shift();
    return result instanceof Error ? new Response("", { status: 429 }) : Response.json({ result });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("tradeHistory", () => {
  it("uses confirmed versioned transactions, exact raw balances and lookup-table fee accounts", async () => {
    vi.stubEnv("SOLANA_MAINNET_RPC_URL", "https://rpc.invalid");
    const fetch = rpc([{ signature: "tx" }], swap());
    expect(await tradeHistory(wallet)).toEqual({
      rows: [
        {
          signature: "tx",
          time: 1234,
          status: "confirmed",
          inputMint: USDC_MINT,
          outputMint: SKR_MINT,
          input: "1.000001",
          output: "3.21",
          feeSol: 0.000005,
          fairmark: true,
        },
      ],
      scanned: 1,
      partial: false,
    });
    expect(
      fetch.mock.calls.map(([url, init]) => [url, JSON.parse(String(init.body))]),
    ).toMatchObject([
      [
        "https://rpc.invalid",
        {
          method: "getSignaturesForAddress",
          params: [wallet, { limit: 10, commitment: "confirmed" }],
        },
      ],
      [
        "https://rpc.invalid",
        {
          method: "getTransaction",
          params: [
            "tx",
            { encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 0 },
          ],
        },
      ],
    ]);
  });

  it("accepts legacy Jupiter sells and treats a memo without payment as unattributed", async () => {
    const tx = swap();
    tx.transaction.message.instructions[0] = {
      programId: jupiter,
      data: getBase58Decoder().decode(Uint8Array.of(229, 23, 203, 151, 122, 227, 173, 42)),
      accounts: ["token", wallet, "skr-account", "usdc-account", jupiter, USDC_MINT, jupiter],
    };
    tx.meta.preTokenBalances = [balance(2, "1000000000")];
    tx.meta.postTokenBalances = [balance(1, "1000000")];
    const fetch = rpc(tx);
    expect((await tradeHistory(wallet, "tx")).rows).toMatchObject([
      {
        status: "confirmed",
        inputMint: SKR_MINT,
        outputMint: USDC_MINT,
        input: "1",
        output: "1",
        fairmark: false,
      },
    ]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("does not attribute missing credits, incorrect destinations, or unrelated memos", async () => {
    const noCredit = swap("one");
    noCredit.meta.postTokenBalances[2] = balance(3, "1500");
    const foreign = swap("two");
    foreign.transaction.message.instructions[0] = {
      ...route,
      accounts: route.accounts.slice(0, -1),
    };
    const wrongMemo = swap("three");
    wrongMemo.transaction.message.instructions[1] = { ...memo, parsed: "mk1:fairmark:other:abc" };
    rpc(
      ["one", "two", "three"].map((signature) => ({ signature })),
      noCredit,
      foreign,
      wrongMemo,
    );
    expect((await tradeHistory(wallet)).rows.map((row) => row.fairmark)).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("uses only the route accounts when another wallet account transfers the same mint", async () => {
    const tx = swap();
    tx.transaction.message.accountKeys.push({
      pubkey: "second-usdc",
      writable: true,
      signer: false,
      source: "transaction",
    });
    tx.meta.preTokenBalances.push(balance(4, "12000000"));
    tx.meta.postTokenBalances.push(balance(4, "2000000"));
    const transfer = {
      program: "spl-token",
      parsed: {
        type: "transferChecked",
        info: { source: "second-usdc", destination: "elsewhere" },
      },
    };
    const { message } = tx.transaction;
    rpc({
      ...tx,
      transaction: {
        ...tx.transaction,
        message: { ...message, instructions: [...message.instructions, transfer] },
      },
    });
    expect((await tradeHistory(wallet, "tx")).rows).toMatchObject([
      { input: "1.000001", output: "3.21" },
    ]);
  });

  it("omits extra transfers using either route account, including nested transfers outside Jupiter", async () => {
    const tx = swap();
    const { message } = tx.transaction;
    const transfer = {
      program: "spl-token",
      parsed: { type: "transfer", info: { source: "usdc-account", destination: "elsewhere" } },
    };
    const nested = {
      program: "spl-token-2022",
      parsed: {
        type: "transferChecked",
        info: { source: "elsewhere", destination: "skr-account" },
      },
    };
    rpc(
      {
        ...tx,
        transaction: {
          ...tx.transaction,
          message: { ...message, instructions: [...message.instructions, transfer] },
        },
      },
      { ...tx, meta: { ...tx.meta, innerInstructions: [{ index: 1, instructions: [nested] }] } },
      {
        ...tx,
        meta: { ...tx.meta, innerInstructions: [{ index: 0, instructions: [transfer, nested] }] },
      },
    );
    expect((await tradeHistory(wallet, "tx")).rows).toEqual([]);
    expect((await tradeHistory(wallet, "tx")).rows).toEqual([]);
    expect((await tradeHistory(wallet, "tx")).rows).toHaveLength(1);
  });

  it("omits unsigned activity, non-swap instructions, mismatched source, non-USDC and ambiguous deltas", async () => {
    const txs = Array.from({ length: 5 }, (_, i) => swap(String(i)));
    txs[0].transaction.message.accountKeys[0].signer = false;
    txs[1].transaction.message.instructions[0] = { ...route, data: "11111111" };
    txs[2].transaction.message.instructions[0] = {
      ...route,
      accounts: [wallet, "other", ...route.accounts.slice(2)],
    };
    txs[3].meta.preTokenBalances[0].mint = "other";
    txs[3].meta.postTokenBalances[0].mint = "other";
    txs[4].meta.postTokenBalances.push({ ...balance(4, "1"), mint: "extra" });
    rpc(
      txs.map((_, i) => ({ signature: String(i) })),
      ...txs,
    );
    expect((await tradeHistory(wallet)).rows).toEqual([]);
  });

  it("reports failed FairMark attempts without inventing fills, skips unrelated failures", async () => {
    const tx = swap();
    tx.meta.err = { InstructionError: [1, "InvalidArgument"] };
    tx.meta.postTokenBalances = tx.meta.preTokenBalances;
    const other = structuredClone(tx);
    other.transaction.signatures = ["other"];
    other.transaction.message.instructions.pop();
    rpc([{ signature: "tx" }, { signature: "other" }], tx, other);
    expect((await tradeHistory(wallet)).rows).toEqual([
      {
        signature: "tx",
        time: 1234,
        status: "failed",
        input: null,
        output: null,
        inputMint: null,
        outputMint: null,
        feeSol: 0.000005,
        fairmark: true,
      },
    ]);
  });

  it("distinguishes unconfirmed signature polls from missing history or throttling", async () => {
    rpc(null);
    expect((await tradeHistory(wallet, "missing")).rows).toMatchObject([
      { signature: "missing", status: "pending", fairmark: false, input: null, output: null },
    ]);
    rpc(
      [{ signature: "tx" }, { signature: "old" }, { signature: "missing" }],
      swap(),
      new Error(),
      null,
    );
    expect(await tradeHistory(wallet)).toMatchObject({
      rows: [{ signature: "tx" }],
      partial: true,
      scanned: 3,
    });
    rpc(new Error());
    await expect(tradeHistory(wallet)).rejects.toThrow();
    rpc(new Error());
    await expect(tradeHistory(wallet, "missing")).rejects.toThrow();
  });
});

it("continues from the last scanned signature even when no fills match", async () => {
  const fetch = rpc(
    Array.from({ length: 10 }, (_, i) => ({ signature: "tx" + i })),
    ...Array(10).fill(null),
    [],
  );
  const first = await tradeHistory(wallet);
  expect(first).toMatchObject({ nextBefore: "tx9", scanned: 10, rows: [] });
  const last = await tradeHistory(wallet, undefined, first.nextBefore);
  expect(last.nextBefore).toBeUndefined();
  expect(JSON.parse(String(fetch.mock.calls.at(-1)?.[1].body)).params[1].before).toBe("tx9");
});
