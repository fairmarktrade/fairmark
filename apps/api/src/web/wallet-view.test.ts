import { it, expect } from "vitest";
import { portfolioView, quoteCurrent } from "./wallet-view.js";
it("escapes untrusted token symbols and shows absent P&L as unavailable", () => {
  const view = portfolioView({
    available: true,
    totalValueUsd: 12,
    totalRealizedPnlUsd: null,
    totalUnrealizedPnlUsd: null,
    hiddenTokenCount: 2,
    balances: [
      {
        symbol: "<img>",
        tokenAddress: "abc",
        balance: 1,
        priceUsd: 12,
        valueUsd: 12,
        name: "a",
        network: "Solana",
      },
    ],
  });
  expect(view).not.toContain("<img>");
  expect(view).toContain("100.0%");
  expect(view).toContain("2 hidden");
  expect(view).toContain("—");
});
it("invalidates old, disconnected and edited approvals", () => {
  const valid = { wallet: "a", intent: "payload", deadline: 110 };
  expect(quoteCurrent(valid, "a", "payload", 100)).toBe(true);
  expect(quoteCurrent(valid, null, "payload", 100)).toBe(false);
  expect(quoteCurrent(valid, "b", "payload", 100)).toBe(false);
  expect(quoteCurrent(valid, "a", "other", 100)).toBe(false);
  expect(quoteCurrent(valid, "a", "payload", 110)).toBe(false);
});
