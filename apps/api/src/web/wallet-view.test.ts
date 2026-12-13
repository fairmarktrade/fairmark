import { it, expect } from "vitest";
import { portfolioView, quoteCurrent, walletChoices } from "./wallet-view.js";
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

it("only offers compatible names and fixed installation URLs", () => {
  const html = walletChoices(["Phantom", "Other <wallet>"]);
  expect(html).toContain('data-connect="Phantom"');
  expect(html).toContain("Other &lt;wallet&gt;");
  expect(html).toContain('href="https://backpack.app/download"');
  expect(html).not.toContain('data-connect="Backpack"');
  expect(html).not.toMatch(/watch-key|Watch a public address|Not detected|WalletConnect/);
});
