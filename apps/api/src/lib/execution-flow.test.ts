import { afterEach, it, expect, vi } from "vitest";
import { getBase58Decoder } from "@solana/kit";
import { PublicKey, Keypair, VersionedTransaction } from "@solana/web3.js";
import {
  TREASURY_VAULT,
  treasuryTokenAccount,
  MEMO_PROGRAM_ID,
  TREASURY_REGISTRY,
} from "./treasury.js";
import { executeQuote } from "./execution.js";
const token = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  jup = "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4",
  mint = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
  usdc = TREASURY_REGISTRY.mints.USDC;
afterEach(() => vi.unstubAllGlobals());
it.each(["buy", "sell", "failed", "wrong-fee"] as const)(
  "builds and simulates a guarded %s without signing",
  async (mode) => {
    const wallet = Keypair.generate().publicKey.toBase58();
    const buy = mode !== "sell",
      srcMint = buy ? usdc : mint,
      dstMint = buy ? mint : usdc;
    const ata = (m: string) =>
      PublicKey.findProgramAddressSync(
        [wallet, token, m].map((x) => new PublicKey(x).toBuffer()),
        new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"),
      )[0].toBase58();
    const fee = treasuryTokenAccount("USDC");
    const keys = [
      wallet,
      ata(srcMint),
      ata(dstMint),
      srcMint,
      dstMint,
      token,
      token,
      jup,
      "D8cy77BBepLMngZx6ZukaTff5hCt1HrWyKk3Hnd9oitf",
      jup,
      fee,
    ];
    const account = (owner: string, raw: Buffer, lamports = 2000000) => ({
      owner,
      data: [raw.toString("base64"), "base64"],
      lamports,
    });
    const balance = (m: string, total: number, who = wallet) => {
      const a = Buffer.alloc(165);
      new PublicKey(m).toBuffer().copy(a);
      new PublicKey(who).toBuffer().copy(a, 32);
      a.writeBigUInt64LE(BigInt(total), 64);
      return account(token, a);
    };
    const mintData = Buffer.alloc(82);
    mintData[44] = 6;
    mintData[45] = 1;
    const principal = buy ? 100000000 : 1000000,
      output = buy ? 999000 : 99900000;
    const route = Buffer.alloc(40);
    Buffer.from("bb64facc31c4af14", "hex").copy(route);
    route.writeBigUInt64LE(BigInt(principal), 8);
    route.writeBigUInt64LE(BigInt(output), 16);
    route.writeUInt16LE(50, 24);
    route.writeUInt16LE(10, 26);
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string, opts: RequestInit) => {
      if (url.startsWith("https://api.jup.ag/")) {
        expect(new URL(url).searchParams.get("feeAccount")).toBe(fee);
        return Response.json({
          inputMint: srcMint,
          outputMint: dstMint,
          inAmount: String(principal),
          outAmount: String(output),
          otherAmountThreshold: String((output * 995) / 1000),
          slippageBps: 50,
          swapMode: "ExactIn",
          routePlan: [{ swapInfo: { label: "Fixture" } }],
          setupInstructions: [],
          swapInstruction: {
            programId: jup,
            accounts: keys.map((pubkey, i) => ({
              pubkey,
              isSigner: i === 0,
              isWritable: [1, 2, 10].includes(i),
            })),
            data: route.toString("base64"),
          },
        });
      }
      const { method, params } = JSON.parse(String(opts.body));
      calls.push(method);
      const result = (value: unknown) => Response.json({ result: { value } });
      if (method === "getMultipleAccounts")
        return result(
          params[0].length === 1
            ? [account(token, mintData)]
            : [
                balance(srcMint, principal),
                balance(dstMint, 0),
                balance(usdc, 0, TREASURY_VAULT),
                account(wallet, Buffer.alloc(0)),
              ],
        );
      if (method === "getLatestBlockhash")
        return result({ blockhash: mint, lastValidBlockHeight: 500 });
      if (method === "getFeeForMessage") return result(19000);
      if (method !== "simulateTransaction") throw Error("unexpected RPC");
      const tx = VersionedTransaction.deserialize(Buffer.from(params[0], "base64"));
      expect(tx.signatures[0].every((b) => !b)).toBe(true);
      const memo = tx.message.compiledInstructions.at(-1)!;
      expect(tx.message.staticAccountKeys[memo.programIdIndex].toBase58()).toBe(MEMO_PROGRAM_ID);
      expect(Buffer.from(memo.data).toString()).toMatch(/^mk1:fairmark:swap:[a-f0-9]{24}$/);
      const index = (k: string) =>
        tx.message.staticAccountKeys.findIndex((a) => a.toBase58() === k);
      const transfer = Buffer.alloc(9);
      transfer[0] = 3;
      transfer.writeBigUInt64LE(mode === "wrong-fee" ? 1n : 100000n, 1);
      return result({
        err: mode === "failed" ? "failed" : null,
        accounts: [
          balance(srcMint, 0),
          balance(dstMint, output),
          balance(usdc, 100001, TREASURY_VAULT),
          account(wallet, Buffer.alloc(0), 1981000),
        ],
        innerInstructions: [
          {
            instructions: [
              {
                programIdIndex: index(token),
                data: getBase58Decoder().decode(transfer),
                accounts: [1, index(fee)],
              },
            ],
          },
        ],
      });
    });
    const q = await executeQuote(
      {
        side: buy ? "buy" : "sell",
        wallet,
        amount: buy ? "100" : "1",
        mint,
        market: "nvidia",
        limitBps: 100,
        slippageBps: 50,
      },
      {
        mark: 100,
        venues: 2,
        listings: [
          {
            mint,
            symbol: "TEST",
            issuer: "test",
            collision: false,
            security: null,
            pool: { address: "pool", name: "pool", priceUsd: 100, liquidityUsd: 1e6, dex: "test" },
          },
        ],
      },
    );
    expect(calls).toContain("simulateTransaction");
    expect(q.blocked).toBe(mode === "failed" || mode === "wrong-fee");
    if (q.blocked) expect(q.prepared).toBeNull();
    else expect(q.prepared?.feeUsdc).toBe("0.1");
  },
);
