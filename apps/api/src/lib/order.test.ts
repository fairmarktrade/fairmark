import { describe, it, expect } from "vitest";
import { checkOrder, type Order, type Book, type Listing } from "./order.js";

const address = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
const listing: Listing = {
  mint: address,
  issuer: "xStocks",
  symbol: "NVDAX",
  collision: false,
  pool: {
    priceUsd: 100,
    liquidityUsd: 200_000,
    address: "pool",
    dex: "raydium",
    name: "NVDA / USDC",
  },
  security: { mintAuthorityActive: false, freezeAuthorityActive: false },
};
const book: Book = { mark: 100, venues: 4, listings: [listing] };
const buy: Order = { market: "nvidia", side: "buy", sizeUsd: 1000, limitBps: 200, feeBps: 10 };
const other = { ...listing, mint: "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv", symbol: "NVDA" };
const withPool = (over: Partial<NonNullable<Listing["pool"]>>) => ({
  ...listing,
  pool: { ...listing.pool!, ...over },
});

describe("equal quantity order checks", () => {
  it("uses the pool invariant for exact buy output and sell input, plus an external cash fee", () => {
    // Start with 1,000 tokens and $100,000. Moving ten tokens changes cash by k/(1000 +/- 10) - 100000.
    const buyResult = checkOrder(book, buy);
    expect(buyResult.decision).toBe("ALLOW");
    expect(buyResult.selected).toMatchObject({ costUsd: 11.11, costBps: 111.11, feeUsd: 1.01 });
    const sale = checkOrder(book, { ...buy, side: "sell", mint: address });
    expect(sale.selected).toMatchObject({ costUsd: 10.89, costBps: 108.91, feeUsd: 0.99 });
    expect(buyResult.ladder.map((r) => r.sizeUsd)).toEqual([500, 1000, 2000]);
    expect(buyResult.ladder[2].decision).toBe("BLOCK");
  });
  it("shows a real discount as negative and calculates before rounding", () => {
    expect(
      checkOrder({ ...book, listings: [withPool({ priceUsd: 98 })] }, buy).selected!.costUsd,
    ).toBeLessThan(0);
    expect(checkOrder(book, { ...buy, feeBps: 0, limitBps: 101.01 }).decision).toBe("BLOCK");
  });
  it("checks depth at inclusive boundaries and excludes blocked discounts", () => {
    const check = (sizeUsd: number) => checkOrder(book, { ...buy, limitBps: 3500, sizeUsd });
    expect(check(2000).decision).toBe("WARN");
    expect(check(10000).selected).toMatchObject({
      decision: "BLOCK",
      costUsd: null,
      reasons: ["DEPTH_LIMIT"],
    });
    const mismatch = withPool({ priceUsd: 1 });
    const ranked = checkOrder({ ...book, listings: [mismatch, other] }, buy);
    expect(ranked.selected?.mint).toBe(other.mint);
    expect(ranked.comparisons[1]).toMatchObject({ costBps: null, reasons: ["UNIT_GAP"] });
  });
  it("re-ranks at each size and keeps a pinned sell on its own mint", () => {
    const thin = withPool({ priceUsd: 98, liquidityUsd: 80_000 });
    const books = { ...book, listings: [thin, other] };
    const order = { ...buy, limitBps: 500 };
    expect(checkOrder(books, order).ladder.map((c) => c.mint)).toEqual([
      address,
      address,
      other.mint,
    ]);
    expect(
      checkOrder(books, { ...order, mint: address, side: "sell" }).ladder.every(
        (c) => c.mint === address,
      ),
    ).toBe(true);
    expect(checkOrder(book, { ...buy, mint: address.toLowerCase() })).toMatchObject({
      selected: null,
      decision: "BLOCK",
      reasons: ["MINT_UNAVAILABLE"],
    });
  });
  it("fails closed without evidence and reports collisions and authority risks", () => {
    for (const partial of [
      { mark: 0 },
      { venues: 1 },
      { listings: [] },
      { listings: [{ ...listing, pool: null }] },
    ]) {
      expect(checkOrder({ ...book, ...partial }, buy).decision).toBe("BLOCK");
    }
    const risky = {
      ...listing,
      collision: true,
      security: { freezeAuthorityActive: true, mintAuthorityActive: false },
    };
    expect(checkOrder({ ...book, listings: [risky] }, buy)).toMatchObject({
      decision: "WARN",
      reasons: ["SYMBOL_SHARED", "FREEZE_AUTHORITY"],
    });
    expect(checkOrder({ ...book, listings: [{ ...listing, security: null }] }, buy).decision).toBe(
      "WARN",
    );
  });
  it("surfaces the deepest measured pool before missing data when size blocks every route", () => {
    const missing = { ...other, pool: null, mint: "11111111111111111111111111111111" };
    const shallow = { ...other, pool: { ...listing.pool!, liquidityUsd: 50000 } };
    const check = checkOrder(
      { ...book, listings: [missing, shallow, listing] },
      { ...buy, sizeUsd: 20000 },
    );
    expect(check.selected).toMatchObject({
      mint: address,
      decision: "BLOCK",
      reasons: ["DEPTH_LIMIT"],
    });
  });
  it("keeps all scenarios inside contract bounds", () => {
    for (const sizeUsd of [1, 10_000_000]) {
      const ladder = checkOrder(book, { ...buy, sizeUsd }).ladder;
      expect(ladder).toHaveLength(2);
      expect(ladder.every((r) => r.sizeUsd >= 1 && r.sizeUsd <= 10_000_000)).toBe(true);
    }
  });
});
