import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const url = process.env.BASE_URL || "http://127.0.0.1:18879";
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const output = process.env.SCREENSHOT_DIR;
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const failures = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) failures.push(message.text());
  });
  page.on("pageerror", (error) => failures.push(error.message));
  page.setDefaultTimeout(20000);
  await page.goto(url);
  const wait = async () => page.locator("#result [data-decision]").first().waitFor();
  const shot = async (name) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.race([
        new Promise((resolve) => setTimeout(resolve, 3000)),
        Promise.all(
          [...document.images]
            .filter(
              (img) => img.getClientRects().length && img.getBoundingClientRect().top < innerHeight,
            )
            .map((img) => img.decode().catch(() => {})),
        ),
      ]);
    });
    if (output)
      await page.screenshot({ path: output + "/" + name + ".png", animations: "disabled" });
  };
  async function checkFooter(width, height, fits = false) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(async () => {
      await document.fonts.ready;
      const root = document.documentElement;
      window.scrollTo({ top: root.scrollHeight, behavior: "instant" });
      const footer = document.querySelector("footer");
      const bounds = footer.getBoundingClientRect();
      const lastPanel = Math.max(
        ...[...document.querySelectorAll("main, .compare, .ticket, #catalog")].map(
          (el) => el.getBoundingClientRect().bottom,
        ),
      );
      const links = [...footer.querySelectorAll("a")];
      return {
        gap: innerHeight - bounds.bottom,
        overflow: root.scrollWidth - innerWidth,
        scroll: scrollY,
        overlap: lastPanel - bounds.top,
        linksFit:
          links.length > 0 &&
          links.every((link) => {
            const box = link.getBoundingClientRect();
            return (
              box.left >= 0 &&
              box.right <= innerWidth &&
              box.top >= 0 &&
              box.bottom <= innerHeight + 1
            );
          }),
      };
    });
    const context = page.url() + " at " + width + "x" + height + " " + JSON.stringify(layout);
    assert.ok(Math.abs(layout.gap) <= 1, "footer detached from page bottom " + context);
    if (fits) assert.equal(layout.scroll, 0, "unnecessary scrolling " + context);
    assert.equal(layout.overflow, 0, "page wider than footer " + context);
    assert.ok(layout.overlap <= 1 && layout.linksFit, "footer overlaps or clips " + context);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  }
  await wait();
  await page.locator("#markets [data-market=nvidia]").waitFor();
  await checkFooter(1000, 1500, true);
  await checkFooter(1920, 1600, true);
  await checkFooter(320, 740);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await shot("terminal");
  const count = async () =>
    (await page.locator("#plot svg").getAttribute("data-points")).split(";").length;
  const week = await count();
  await page.locator("[data-days='1']").click();
  assert.ok((await count()) < week);
  await page.locator("[data-days='7']").click();
  await page.locator("[data-tab=sizes]").click();
  assert.equal(await page.locator("#rows .scenario[data-size]").count(), 3);
  await page.locator("[data-tab=issuers]").click();
  await page.locator("[data-favorite=nvidia]").first().click();
  await page.locator("#watch").click();
  assert.equal(await page.locator("#markets [data-market]").count(), 1);
  await page.locator("#watch").click();
  await page.locator("#sizeUsd").fill("250000");
  await page.locator("#order button[type=submit]").click();
  await page.locator("#result [data-decision=BLOCK]").waitFor();
  await page.locator("[data-tab=venues]").click();
  await page.locator("#rows [data-venue]").first().waitFor();
  await shot("risk");
  await checkFooter(1440, 900);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator("[data-size='1000']").first().click();
  await page.locator("#result [data-decision]").first().waitFor();
  await page.locator("[data-side=sell]").click();
  await page.locator("#mint").selectOption({ index: 1 });
  await wait();
  await page.locator("#save").click();
  await page.reload();
  await page.locator("#saved").click();
  await page.locator("[data-replay]").first().click();
  await wait();
  assert.equal(await page.locator("[data-side=sell]").getAttribute("aria-pressed"), "true");
  await page.locator("#developer").click();
  assert.equal(await page.locator("#run-notice a").getAttribute("href"), "/terms");
  await page.locator("#run").click();
  await page
    .locator("#response")
    .getByText(/"decision"/)
    .first()
    .waitFor();
  await shot("api");
  await page.goto(url);
  await page.setViewportSize({ width: 390, height: 844 });
  await wait();
  await shot("mobile");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator("#browse").click();
  await page.locator("#search").fill("circle");
  await page.locator("#markets [data-market=circle-internet-group]").click();
  await page.locator("#instrument").getByText("CRCL", { exact: true }).first().waitFor();
  await wait();
  await page.locator("#plans").click();
  await page.locator("dialog a[href^='mailto:']").waitFor();
  await page.locator("#volume").fill("50000");
  assert.match(await page.locator("#break-even").innerText(), /9.80 bps/);
  await page.keyboard.press("Escape");
  for (const width of [320, 768, 1024, 1110, 1280]) {
    await page.setViewportSize({ width, height: 820 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "horizontal overflow at " + width,
    );
  }
  await page.route(
    "**/api/terminal",
    (route) => route.fulfill({ status: 503, json: { error: "Market inputs unavailable." } }),
    { times: 1 },
  );
  await page.locator("#check").click();
  await page.locator("#result .negative").waitFor();
  await checkFooter(1000, 1500, true);
  assert.equal(await page.locator("#result [data-decision]").count(), 0);
  await page.locator("#check").click();
  await wait();
  await page.goto(url + "/status");
  await checkFooter(1440, 1440, true);
  await checkFooter(320, 740);
  await page.goto(url + "/terms");
  for (const [width, height] of [
    [1440, 1000],
    [390, 844],
    [320, 740],
  ]) {
    await checkFooter(width, height);
    const clear = await page.evaluate(() => {
      const nav = document.querySelector(".island-nav").getBoundingClientRect();
      return document.querySelector("main .eyebrow").getBoundingClientRect().top > nav.bottom;
    });
    assert.ok(clear, "terms header obscures content at " + width);
    if (width > 320) await shot("terms-" + width);
  }
  const contents = page.locator("#contents a");
  assert.equal(await contents.count(), await page.locator("main section").count());
  await page.locator('#contents a[href="#liability"]').click();
  await page.locator("#liability h2").waitFor();
  assert.ok(page.url().endsWith("#liability"));
  const file = await page.request.get(url + "/terms.md");
  assert.ok(file.ok());
  assert.match(file.headers()["content-disposition"], /attachment.*FairMark-Terms-/);
  assert.equal(
    await file.text(),
    readFileSync(new URL("../../../TERMS.md", import.meta.url), "utf8"),
  );
  assert.deepEqual(failures, []);
  console.log(
    "PASS markets, watchlist, risk, venues, pinned sell, saved check replay, API, mobile, pilot, footers, terms",
  );
} finally {
  await browser.close();
}
