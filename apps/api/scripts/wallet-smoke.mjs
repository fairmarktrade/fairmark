// No real extension or broadcast. Live read-only quote, then isolated approval fixture.
import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { Keypair, TransactionMessage, VersionedTransaction, SystemProgram } from "@solana/web3.js";
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const base = process.env.BASE_URL || "http://127.0.0.1:18879";
const mint = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
const payerKey = Keypair.generate().publicKey;
const wallet = payerKey.toBase58();
const tx = new VersionedTransaction(
  new TransactionMessage({
    payerKey,
    recentBlockhash: SystemProgram.programId.toBase58(),
    instructions: [
      SystemProgram.transfer({ fromPubkey: payerKey, toPubkey: payerKey, lamports: 0 }),
    ],
  }).compileToV0Message(),
);
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(25000);
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = async (n) => {
    if (process.env.SCREENSHOT_DIR)
      await page.screenshot({ path: process.env.SCREENSHOT_DIR + "/" + n + ".png" });
  };
  await page.goto(base);
  await page.locator("#result [data-decision]").waitFor();
  await page.locator("#wallet-open").click();
  await page.locator("#watch-key").waitFor();
  await shot("connect");
  await page.locator("#watch-key").fill(wallet);
  await page.locator("#watch-address button").click();
  await page
    .locator("#w-content")
    .getByText(/CoinGecko|Portfolio unavailable|Could not load/)
    .first()
    .waitFor();
  console.log("portfolio", (await page.locator("#w-content").innerText()).slice(0, 100));
  await page.locator("#w-trades").click();
  await page.locator("#w-content h3").waitFor();
  console.log("history", (await page.locator("#w-content").innerText()).slice(0, 95));
  await page.locator("#disconnect").click();
  await page.locator("#trade-open").click();
  await page.locator("#w-mint").selectOption(mint);
  await page.locator("#w-amount").fill("100");
  await page.locator("#w-quote").click();
  await page.locator("#ttl").waitFor();
  await shot("quote");
  assert.equal(await page.locator("#w-sign").count(), 0);
  console.log("live", (await page.locator("#w-result").innerText()).slice(0, 330));
  await page.locator("#w-sell").click();
  assert.equal(await page.locator("#w-amount").inputValue(), "");
  await page.locator("#w-amount").fill("1");
  await page.locator("#w-quote").click();
  await page.locator("#ttl").waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  assert.ok(
    await page.locator("#wallet-panel").evaluate((p) => p.scrollWidth <= p.clientWidth + 1),
  );
  assert.equal(await page.locator("#w-address").textContent(), mint);
  assert.ok(await page.locator("#w-address").evaluate((x) => x.scrollWidth <= x.clientWidth + 1));
  assert.ok(
    await page
      .locator("#wallet-body")
      .evaluate(
        (x) =>
          x.getBoundingClientRect().top >=
          document.getElementById("wallet-close").getBoundingClientRect().bottom,
      ),
  );
  await shot("sell");
  await page.keyboard.press("Escape");
  await page.addInitScript(
    ({ wallet, bytes }) => {
      const send = "solana:signAndSendTransaction",
        chain = "solana:mainnet";
      const account = {
        address: wallet,
        publicKey: Uint8Array.from(bytes),
        chains: [chain],
        features: [send],
      };
      window.calls = 0;
      const provider = {
        name: "Phantom",
        version: "1.0.0",
        chains: [chain],
        accounts: [account],
        features: {
          "standard:connect": { connect: async () => ({ accounts: [account] }) },
          "standard:events": { on: () => () => {} },
          [send]: {
            supportedTransactionVersions: [0],
            signAndSendTransaction: async () => {
              window.calls++;
              return [{ signature: new Uint8Array(64).fill(3) }];
            },
          },
        },
      };
      window.addEventListener("wallet-standard:app-ready", (ev) => ev.detail.register(provider));
    },
    { wallet, bytes: [...payerKey.toBytes()] },
  );
  await page.route("**/api/wallet/*/rwas", (r) =>
    r.fulfill({
      json: {
        available: true,
        totalValueUsd: 100,
        hiddenTokenCount: 0,
        balances: [],
        totalRealizedPnlUsd: null,
        totalUnrealizedPnlUsd: null,
      },
    }),
  );
  await page.route("**/api/v1/history", (r) =>
    r.fulfill({
      json: {
        scanned: 1,
        partial: false,
        rows: [],
        nextBefore: r.request().postDataJSON().before ? undefined : "1".repeat(64),
      },
    }),
  );
  await page.route("**/api/v1/trade", (r) =>
    r.fulfill({
      json: {
        intent: r.request().postDataJSON(),
        route: ["Test"],
        symbol: "TEST",
        issuer: "Test",
        expiresAt: Date.now() + 30000,
        prepared: {
          transaction: Buffer.from(tx.serialize()).toString("base64"),
          networkFee: 5000,
          solDebit: 5000,
        },
        feeUsdc: "0.1",
        warnings: ["Test warning"],
        expected: "1",
        minimum: "0.99",
        blocked: false,
      },
    }),
  );
  await page.route("https://api.mainnet-beta.solana.com/**", (r) => {
    errors.push("unexpected RPC");
    return r.abort();
  });
  await page.reload();
  await page.locator("#wallet-open").click();
  await page.locator('[data-connect="Phantom"]').click();
  await page.locator(".w-total").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#trade-open").click();
  await page.locator("#w-quote").click();
  await page.locator("#w-sign").waitFor();
  assert.ok(await page.locator("#w-sign").isDisabled());
  await page.locator("#w-agree").check();
  await page.locator("#w-amount").fill("100");
  assert.equal(await page.locator("#w-sign").count(), 0);
  assert.equal(await page.evaluate(() => window.calls), 0);
  await page.locator("#w-quote").click();
  await page.locator("#w-agree").check();
  await page.locator("#w-sign").click();
  await page.locator("#w-history").click();
  await page.locator("[data-status]").waitFor();
  await page.locator("#w-older button").click();
  await page
    .locator("#w-older")
    .getByText(/older signatures scanned/)
    .waitFor();
  assert.equal(await page.locator("#w-older button").count(), 0);
  assert.equal(await page.evaluate(() => window.calls), 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS watch, history, anonymous buy/sell, mobile, mocked wallet approval, invalidation and receipt",
  );
} finally {
  await browser.close();
}
