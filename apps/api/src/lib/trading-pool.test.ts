import { describe, expect, it } from "vitest";
import { parseTradingPool } from "./trading-pool.js";

const mint = "MintCaseSensitive111111111111111111111111111";

function payloadFor(side: "base" | "quote", overrides: Record<string, unknown> = {}): unknown {
  const attributes = {
    name: "Matched token / USDC",
    address: "PoolAddress111111111111111111111111111111111",
    reserve_in_usd: "125000.5",
    base_token_price_usd: "12.34",
    quote_token_price_usd: "0.9998",
    ...overrides,
  };

  return {
    data: [
      {
        attributes,
        relationships: {
          dex: { data: { id: "raydium" } },
          base_token: { data: { id: side === "base" ? `solana_${mint}` : "solana_USDC" } },
          quote_token: { data: { id: side === "quote" ? `solana_${mint}` : "solana_USDC" } },
        },
      },
    ],
  };
}

describe("parseTradingPool", () => {
  it("uses the base price only when the exact case-sensitive base relationship matches", () => {
    expect(parseTradingPool(payloadFor("base"), mint)).toEqual({
      name: "Matched token / USDC",
      address: "PoolAddress111111111111111111111111111111111",
      dex: "raydium",
      liquidityUsd: 125000.5,
      priceUsd: 12.34,
    });
  });

  it("uses the quote price only when the exact case-sensitive quote relationship matches", () => {
    expect(parseTradingPool(payloadFor("quote"), mint)).toMatchObject({ priceUsd: 0.9998 });
  });

  it("rejects malformed, unmatched, incomplete, and non-positive first-ranked pools", () => {
    expect(parseTradingPool(null, mint)).toBeNull();
    expect(parseTradingPool({ data: [] }, mint)).toBeNull();
    expect(
      parseTradingPool(payloadFor("base", { base_token_price_usd: "Infinity" }), mint),
    ).toBeNull();
    expect(parseTradingPool(payloadFor("base", { reserve_in_usd: "0" }), mint)).toBeNull();

    const invalidFirst = payloadFor("base") as {
      data: Array<{ attributes: Record<string, unknown> }>;
    };
    const validSecond = structuredClone(invalidFirst.data[0]);
    invalidFirst.data[0].attributes.reserve_in_usd = "0";
    invalidFirst.data.push(validSecond);
    expect(parseTradingPool(invalidFirst, mint)).toBeNull();

    const wrongCase = payloadFor("base") as {
      data: Array<{ relationships: { base_token: { data: { id: string } } } }>;
    };
    wrongCase.data[0].relationships.base_token.data.id = `solana_${mint.toLowerCase()}`;
    expect(parseTradingPool(wrongCase, mint)).toBeNull();

    const bothSides = payloadFor("base") as {
      data: Array<{ relationships: { quote_token: { data: { id: string } } } }>;
    };
    bothSides.data[0].relationships.quote_token.data.id = `solana_${mint}`;
    expect(parseTradingPool(bothSides, mint)).toBeNull();
  });
});
