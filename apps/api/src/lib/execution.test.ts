import { safeMinimum, simulatedFee } from "./execution.js";
import { getBase58Decoder } from "@solana/kit";
import { describe, it, expect } from "vitest";
import {
  amountRaw,
  formatRaw,
  routeGuard,
  tradeSchema,
  verifyBalances,
  verifyRouteBytes,
} from "./execution.js";
import { treasuryTokenAccount } from "./treasury.js";
const mint = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
const request = {
  market: "nvidia",
  mint,
  side: "buy",
  amount: "100",
  slippageBps: 50,
  limitBps: 100,
};
describe("execution boundary", () => {
  it("accepts only exact decimal inputs without lost units", () => {
    expect(amountRaw("23.012345", 6)).toBe(23012345n);
    expect(formatRaw(23012345n, 6)).toBe("23.012345");
    for (const v of ["1e6", "0", "0.0000001", "-2", "18446744073709551616"])
      expect(() => amountRaw(v, 6)).toThrow();
  });
  it("never accepts a caller's tx, external destination or unbounded slippage", () => {
    expect(tradeSchema.safeParse(request).success).toBe(true);
    for (const value of [
      { feeAccount: mint },
      { tx: "attack" },
      { wallet: "111" },
      { slippageBps: 300 },
      { limitBps: -1 },
    ])
      expect(tradeSchema.safeParse({ ...request, ...value }).success).toBe(false);
  });
  it("tests the worst fill, including slippage, against the cost limit on both sides", () => {
    expect(routeGuard("buy", 100, 1, 0.98, 100, 100).blocked).toBe(true);
    expect(routeGuard("sell", 1, 100, 99.5, 100, 100).blocked).toBe(false);
    expect(routeGuard("sell", 1, 100, 98, 100, 100).blocked).toBe(true);
  });
  it("rejects mismatched encoded amount, slippage, or fee", () => {
    const bytes = Buffer.from(
      "bb64facc31c4af1400e1f505000000002966a3040000000032000a00000001000000cc0110270001",
      "hex",
    );
    expect(() => verifyRouteBytes(bytes, 100000000n, 77817385n, 50)).not.toThrow();
    for (const i of [0, 8, 16, 24, 26, 28]) {
      const changed = Buffer.from(bytes);
      changed[i] ^= 1;
      expect(() => verifyRouteBytes(changed, 100000000n, 77817385n, 50)).toThrow();
    }
  });
  it("requires the exact spend, minimum delivery and treasury fee", () => {
    expect(treasuryTokenAccount("USDC")).not.toBe(mint);
    const verify = (spent: bigint, received: bigint, paid: bigint) =>
      verifyBalances(spent, received, paid, 100000000n, 990n, 100000n);
    expect(() => verify(100000000n, 990n, 100000n)).not.toThrow();
    for (const args of [
      [100000001n, 990n, 100000n],
      [100000000n, 989n, 100000n],
      [100000000n, 990n, 0n],
    ])
      expect(() => verify(args[0], args[1], args[2])).toThrow();
  });
});

it("uses the lower encoded bound and rejects inflated advertised minimums", () => {
  expect(safeMinimum(1001n, 50, 996n)).toBe(995n);
  expect(() => safeMinimum(1001n, 50, 1000n)).toThrow();
});
it("counts the simulated fee without concurrent treasury deposits", () => {
  const keys = [
    "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    treasuryTokenAccount("USDC"),
    "elsewhere",
  ];
  const data = getBase58Decoder().decode(Uint8Array.of(3, 25, 0, 0, 0, 0, 0, 0, 0));
  expect(
    simulatedFee(
      [
        { programIdIndex: 0, data, accounts: [2, 1] },
        { programIdIndex: 0, data, accounts: [2, 2] },
      ],
      (i) => keys[i],
    ),
  ).toBe(25n);
});
