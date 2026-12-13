import { readPublicAsset } from "../lib/public-pages.js";
import { describe, it, expect } from "vitest";
import { renderTerminal } from "./shell.js";
import { receipt, marketRows, comparisonRows, marketHeader } from "./views.js";
import { ticket, readSaved, transition } from "./state.js";
import { sample } from "./sample.js";

describe("trading terminal", () => {
  it("serves only the allowlisted wallet marks as SVG", async () => {
    for (const wallet of ["phantom", "solflare", "backpack", "walletconnect", "jupiter"]) {
      const asset = readPublicAsset("wallet-" + wallet + ".svg");
      expect(asset?.headers.get("content-type")).toBe("image/svg+xml");
      expect(await asset!.text()).toMatch(/^<svg /);
    }
    expect(readPublicAsset("wallet-unknown.svg")).toBeNull();
  });
  it("only exposes allowlisted install choices and omits the wallet network eyebrow", () => {
    expect(renderTerminal()).not.toContain("SOLANA · MAINNET");
    expect(renderTerminal()).not.toContain("data-install");
    expect(renderTerminal("/", "", "none")).not.toContain("data-install");
    expect(renderTerminal("/", "", 'evil" onload=bad')).not.toContain("data-install");
    expect(renderTerminal("/", "", "Jupiter")).toContain('data-install="Jupiter"');
  });
  it("versions both entry assets together on each page", () => {
    for (const path of ["/", "/developers"] as const) {
      const html = renderTerminal(path, "abcd1234");
      expect(html).toContain('href="/terminal.css?v=abcd1234"');
      expect(html).toContain('src="/terminal.js?v=abcd1234"');
    }
  });
  it("shares the correct static preview on each entry point", async () => {
    for (const path of ["/", "/developers"] as const) {
      const html = renderTerminal(path);
      expect(html).toContain(`property="og:url" content="https://fairmark.trade${path}"`);
      expect(html).toContain(path === "/" ? "Solana trading terminal" : "Order API playground");
      expect(html).toContain('name="twitter:card" content="summary_large_image"');
      expect(html).toContain('name="twitter:site" content="@fairmark_trade"');
      expect(html.match(/https:\/\/fairmark\.trade\/assets\/terminal-v1.png/g)).toHaveLength(2);
      expect(html).toContain('property="og:image:alt"');
      expect(html).toContain('name="twitter:image:alt"');
    }
    const asset = readPublicAsset("terminal-v1.png");
    expect(asset?.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await asset!.arrayBuffer());
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1280, 640]);
  });

  it("makes the web order workflow primary with visible credits and developer entry", () => {
    const page = renderTerminal();
    for (const text of [
      'href="/developers"',
      'href="/install"',
      'id="order"',
      'id="search"',
      "Data by Coingecko API",
      "GeckoTerminal",
      'id="limitBps"',
      'id="feeBps"',
    ])
      expect(page).toContain(text);
    expect(page).not.toContain("COINGECKO_API_KEY");
    expect(page).toMatch(
      /By selecting Check order, you agree to the <a href="\/terms"[^>]*>Terms of Use<\/a>[^]*id="check"/,
    );
  });
  it("renders escaped identity, sign, authority and unit risk without an executable promise", () => {
    const data = sample();
    data.book.name = '<img onerror="test">';
    expect(marketHeader(data, false)).toContain("&lt;img");
    expect(receipt(data)).toContain("Freeze authority is active");
    expect(receipt(data)).toContain("Estimated cost");
    expect(comparisonRows(data)).toContain("Price gap");
    expect(marketRows([], [], "nvidia")).toContain("No markets");
  });
  it("rejects empty or out-of-range numbers, preserves explicit zero limits and requires a sell mint", () => {
    const fields = {
      market: "nvidia",
      side: "buy",
      sizeUsd: "1000",
      feeBps: "0",
      limitBps: "0",
      mint: "",
    };
    expect(ticket(fields)).toEqual({
      market: "nvidia",
      side: "buy",
      sizeUsd: 1000,
      limitBps: 0,
      feeBps: 0,
    });
    for (const bad of [
      { side: "sell" },
      { market: "?" },
      { feeBps: "" },
      { limitBps: "" },
      { sizeUsd: "0" },
      { limitBps: "3501" },
    ])
      expect(ticket({ ...fields, ...bad })).toBeNull();
  });
  it("signals only a changed decision for the same order during automatic checks", () => {
    const a = sample();
    expect(transition(a, a)).toBe("");
    expect(transition(a, { ...a, decision: "BLOCK" })).toContain("WARN → BLOCK");
    expect(transition(a, sample(90000))).toBe("");
  });
  it("recovers from invalid local storage without showing a stale check", () => {
    expect(readSaved("not valid")).toEqual([]);
    expect(readSaved(JSON.stringify([sample().order, {}, null, { market: "fake" }]))).toEqual([
      sample().order,
    ]);
  });
});
