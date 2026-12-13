// No real extension or broadcast. Live read-only quote, then isolated approval fixture.
import { getBase58Decoder } from "@solana/kit";
import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { Keypair, TransactionMessage, VersionedTransaction, SystemProgram } from "@solana/web3.js";
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const base = process.env.BASE_URL || "http://127.0.0.1:18879";
const mint = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
const ephemeral = Keypair.generate();
const payerKey = ephemeral.publicKey;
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
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(25000);
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = async (n) => {
    if (process.env.SCREENSHOT_DIR)
      await page.screenshot({ path: process.env.SCREENSHOT_DIR + "/" + n + ".png" });
  };
  let portfolioRequests = 0;
  page.on("request", (r) => {
    if (/^\/api\/(wallet\/|v1\/history)/.test(new URL(r.url()).pathname)) portfolioRequests++;
  });
  await page.goto(base);
  await page.locator("#result [data-decision]").waitFor();
  await page.locator("#wallet-open").click();
  await page.locator("#w-detect").waitFor();
  assert.equal(await page.locator("#wallet-body input, [data-connect]").count(), 0);
  const install = process.env.EXPECT_INSTALL_WALLET;
  assert.equal(await page.locator(".w-install").count(), install ? 1 : 0);
  assert.doesNotMatch(
    await page.locator("#wallet-panel").innerText(),
    /SOLANA · MAINNET|Get a wallet/,
  );
  const versions = await page
    .locator('script[src^="/terminal.js"],link[href^="/terminal.css"]')
    .evaluateAll((nodes) =>
      nodes.map((node) => new URL(node.src || node.href).searchParams.get("v")),
    );
  assert.equal(versions.length, 2);
  assert.ok(versions[0] && versions[0] === versions[1]);
  async function checkIcons(selector, expected) {
    const marks = page.locator(selector + " .w-icon img");
    assert.equal(await marks.count(), expected);
    await marks.evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    assert.ok(
      await marks.evaluateAll((images) =>
        images.every(
          (img) =>
            img.naturalWidth > 0 && img.getBoundingClientRect().width >= 18 && img.alt === "",
        ),
      ),
    );
    assert.ok(
      await page.locator("#wallet-body").evaluate((x) => x.scrollWidth <= x.clientWidth + 1),
    );
  }
  if (install) {
    await checkIcons(".w-install", 1);
    assert.equal((await page.locator(".w-install a").innerText()).trim(), "Get " + install);
  }
  await shot("connect");
  const modal = page.locator("#wallet-panel");
  await page.locator("#wallet-title").click();
  assert.ok(await modal.isVisible());
  await page.mouse.down();
  await page.mouse.move(5, 5);
  await page.mouse.up();
  assert.ok(await modal.isVisible());
  await page.mouse.click(5, 5);
  assert.ok(await modal.isHidden());
  await page.locator("#wallet-open").click();
  await page.locator("#wallet-close").click();
  assert.ok(await modal.isHidden());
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
  assert.equal(portfolioRequests, 0);
  const featured = ["Phantom", "Solflare", "Backpack"];
  // An installed extension may expose its own namespace only after page load.
  await page.locator("#wallet-open").click();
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
  // Only pre-sign this zero-value self-transfer with a dummy blockhash.
  // Never expose the signer or forward a submission from this browser.
  const signed = VersionedTransaction.deserialize(tx.serialize());
  signed.sign([ephemeral]);
  await page.route("**/api/v1/history", (r) =>
    r.request().postDataJSON().signature
      ? r.fulfill({ json: { scanned: 0, partial: false, rows: [] } })
      : r.continue(),
  );
  let submissions = 0;
  await page.route("https://api.mainnet-beta.solana.com/**", (r) => {
    const rpc = r.request().postDataJSON();
    if (
      rpc.method !== "sendTransaction" ||
      rpc.params[0] !== Buffer.from(signed.serialize()).toString("base64")
    ) {
      errors.push("unexpected transaction");
      return r.abort();
    }
    submissions++;
    return r.fulfill({ json: { result: getBase58Decoder().decode(signed.signatures[0]) } });
  });
  await page.evaluate(
    ({ wallet, featured, signedBytes }) => {
      for (const name of featured) {
        const provider = {
          ["is" + name]: true,
          publicKey: { toBase58: () => wallet },
          connect: async () => {
            window.connectedName = name;
          },
          disconnect: async () => {},
          on() {},
          off() {},
          signTransaction() {
            return { serialize: () => Uint8Array.from(signedBytes) };
          },
        };
        window[name.toLowerCase()] = name === "Solflare" ? provider : { solana: provider };
      }
    },
    { wallet, featured, signedBytes: [...signed.serialize()] },
  );
  await page.locator('[data-connect="Backpack"]').waitFor();
  await page.locator("#w-detect").click();
  assert.equal(await page.locator("#w-detect span").textContent(), "Up to date");
  await checkIcons(".w-list", 3);
  await shot("providers");
  await page.evaluate(() => {
    const provider = window.phantom.solana;
    const original = provider.connect;
    provider.connect = async () => {
      provider.connect = original;
      throw Error("User rejected");
    };
  });
  await page.getByRole("button", { name: "Connect Phantom" }).click();
  await page
    .locator("#w-error")
    .getByText(/Check Phantom/)
    .waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.connect), "Phantom");
  assert.equal(await page.locator("[data-connect]:disabled").count(), 0);
  assert.equal(portfolioRequests, 0);
  await page.evaluate(() => {
    const provider = window.backpack.solana;
    const connect = provider.connect;
    provider.connect = () =>
      new Promise((resolve) => {
        window.finishPrompt = () => {
          provider.connect = connect;
          resolve();
        };
      });
  });
  await page.locator('[data-connect="Backpack"]').click();
  await page.locator('[data-connect="Backpack"][aria-busy="true"] .w-wait').waitFor();
  await page.touchscreen.tap(5, 5);
  assert.ok(await modal.isHidden());
  await page.evaluate(() => window.finishPrompt());
  await page.locator("#wallet-open").click();
  await page.locator("#w-detect").waitFor();
  assert.equal(portfolioRequests, 0);
  for (const name of featured) {
    await page.locator('[data-connect="' + name + '"]').click();
    assert.equal(await page.evaluate(() => window.connectedName), name);
    await page
      .locator("#w-content")
      .getByText(/CoinGecko|Portfolio unavailable|Could not load/)
      .first()
      .waitFor();
    assert.ok((await page.locator(".w-key").innerText()).includes(wallet));
    if (name === "Backpack") {
      await page.locator("#w-trades").click();
      await page.locator("#w-content h3").waitFor();
    }
    await page.keyboard.press("Escape");
    await page.locator("#trade-open").click();
    await page.locator("#w-quote").click();
    await page.locator("#w-agree").check();
    assert.equal(submissions, featured.indexOf(name));
    await page.locator("#w-sign").click();
    await page
      .locator("#w-history")
      .waitFor({ timeout: 5000 })
      .catch(async (e) => {
        console.error(await page.locator("#w-result").innerText(), errors);
        throw e;
      });
    assert.equal(submissions, featured.indexOf(name) + 1);
    await page.keyboard.press("Escape");
    await page.locator("#wallet-open").click();
    await page.locator("#disconnect").click();
    await page.locator("#wallet-open").click();
  }
  // Six holdings loads, one history page and three receipt status checks.
  assert.equal(portfolioRequests, 10);
  await page.addInitScript(
    ({ wallet, bytes, featured }) => {
      const send = "solana:signAndSendTransaction",
        chain = "solana:mainnet";
      const account = {
        address: wallet,
        publicKey: Uint8Array.from(bytes),
        chains: [chain],
        features: [send],
      };
      window.calls = 0;
      const provider = (name) => ({
        name,
        icon:
          "data:image/svg+xml;base64," +
          btoa(
            '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="11" fill="blue"/></svg>',
          ),
        version: "1.0.0",
        chains: [chain],
        accounts: [account],
        features: {
          "standard:connect": {
            connect: async () => {
              window.connectedName = name;
              return { accounts: [account] };
            },
          },
          "standard:events": { on: () => () => {} },
          [send]: {
            supportedTransactionVersions: [0],
            signAndSendTransaction: async () => {
              window.calls++;
              return [{ signature: new Uint8Array(64).fill(3) }];
            },
          },
        },
      });
      window.addEventListener("wallet-standard:app-ready", (ev) => {
        ev.detail.register(...[...featured.slice(0, 2), "Jupiter"].map(provider));
        window.addWallet = () => ev.detail.register(provider("Backpack"), provider("Other wallet"));
      });
    },
    { wallet, bytes: [...payerKey.toBytes()], featured },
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
  await page.route("https://api.mainnet-beta.solana.com/**", (r) => {
    errors.push("unexpected RPC");
    return r.abort();
  });
  await page.reload();
  await page.locator("#wallet-open").click();
  await page.locator('[data-connect="Jupiter"]').waitFor();
  await page.mouse.move(1, 1);
  for (const [width, height] of [
    [640, 550],
    [320, 568],
    [375, 812],
  ]) {
    await page.setViewportSize({ width, height });
    await checkIcons(".w-list", 3);
    assert.equal(await page.locator(".w-install").count(), install === "Backpack" ? 1 : 0);
    await shot("picker-" + width);
  }
  await page.locator('[data-connect="Jupiter"]').focus();
  await page.evaluate(() => window.addWallet());
  await page.locator('[data-connect="Other wallet"]').waitFor();
  await checkIcons(".w-list", 5);
  assert.equal(await page.locator(".w-install").count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.connect), "Jupiter");
  await page.locator('[data-connect="Other wallet"] .w-icon img').evaluate((img) => {
    img.src = "data:image/png;base64,AAAA";
  });
  await page.locator('[data-connect="Other wallet"] .w-icon svg').waitFor();
  for (const name of ["Other wallet", "Jupiter", "Backpack", "Solflare", "Phantom"]) {
    await page.locator('[data-connect="' + name + '"]').click();
    await page.locator(".w-total").waitFor();
    assert.equal(await page.evaluate(() => window.connectedName), name);
    assert.equal(await page.evaluate(() => window.calls), 0);
    if (name !== "Phantom") {
      await page.locator("#disconnect").click();
      await page.locator("#wallet-open").click();
    }
  }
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
  await page.locator("[data-status]").first().waitFor();
  assert.equal(await page.locator("[data-status]").count(), 2);
  await page.locator("#w-older button").click();
  await page
    .locator("#w-older")
    .getByText(/older signatures scanned/)
    .waitFor();
  assert.equal(await page.locator("#w-older button").count(), 0);
  assert.equal(await page.evaluate(() => window.calls), 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS outside dismissal and cancellation, connected-only portfolios, three injected providers, five Wallet Standard providers, history, anonymous buy/sell, mobile, mocked wallet approval, invalidation and receipt",
  );
} finally {
  await browser.close();
}
