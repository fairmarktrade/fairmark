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
  const html = walletChoices(["Phantom", "Other <wallet>"], undefined, "backpack");
  expect(html).toContain('data-connect="Phantom"');
  expect(html).toContain("Other &lt;wallet&gt;");
  expect(html).toContain('href="https://backpack.app/download"');
  expect(html).not.toContain('data-connect="Backpack"');
  expect(html).not.toMatch(/watch-key|Watch a public address|Not detected|WalletConnect/);
});

it("pairs install and connect labels with the same local wallet icons", () => {
  const names = ["Phantom", "Solflare", "Backpack", "WalletConnect"];
  const connected = walletChoices(names, () => "data:image/png;base64,AAAA");

  for (const name of names) {
    const src = 'src="/assets/wallet-' + name.toLowerCase() + '.svg"';
    expect(connected).toContain(src);
    if (name !== "WalletConnect") expect(walletChoices([], undefined, name)).toContain(src);
  }
  expect(connected.match(/alt=""/g)).toHaveLength(4);
  expect(connected).not.toContain("data:image");
});
it("accepts bounded image data and never uses provider URLs or raw markup", () => {
  const img = "data:image/png;base64,AAAA";
  expect(walletChoices(["Other"], () => img)).toContain('src="' + img + '"');
  for (const source of [
    "https://example.org/a.png",
    img + '" onerror="bad',
    "<svg/>",
    img + "A".repeat(140000),
    undefined,
  ]) {
    const html = walletChoices(["Other"], () => source)
      .split('data-connect="Other"')[1]
      .split("</button>")[0];
    expect(html).toContain("w-icon");
    expect(html).not.toContain("<img");
    expect(html).toContain("Other");
  }
});

it("keeps the detected providers distinct from the missing wallet", () => {
  const html = walletChoices(["Phantom", "Solflare", "Jupiter"]);
  expect(html).toContain('aria-label="Connect Jupiter"');
  expect(html).toContain('src="/assets/wallet-jupiter.svg"');
  expect(html).not.toContain('data-connect="Backpack"');
  expect(html).not.toContain("Get Backpack");
  expect(html).not.toContain("Connect ↗");
  expect(html).toContain('id="w-detect"');
  expect(html).toContain('role="status"');
  expect(html).toContain("recovery phrase");
});
it("omits the install component by default, for none, and for unsupported values", () => {
  for (const setting of [
    undefined,
    "",
    "none",
    "unknown",
    "https://spoof.invalid",
    "phantom,backpack",
  ]) {
    for (const names of [[], ["Jupiter"]]) {
      const html = walletChoices(names, undefined, setting);
      expect(html).not.toMatch(/w-install|Get a wallet|download|chromewebstore/);
      if (!names.length) expect(html).toContain("No wallet detected");
    }
  }
});
it.each(["Phantom", "Backpack", "Solflare", "Jupiter"])(
  "only offers %s when configured and missing",
  (name) => {
    const setting = " " + name.toUpperCase() + " ";
    for (const names of [[], ["Other"]]) {
      const html = walletChoices(names, undefined, setting);
      expect(html).toContain("Get " + name);
      expect(html.match(/<a href="https:/g)).toHaveLength(1);
      if (names.length) expect(html).toContain('data-connect="Other"');
    }
    expect(walletChoices([name], undefined, setting)).not.toContain("w-install");
  },
);
