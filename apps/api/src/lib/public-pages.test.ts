import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  APK_RELEASE_URL,
  DAPP_STORE_DEEP_LINK,
  DAPP_STORE_PACKAGE,
  PUBLIC_ASSET_FILES,
  renderInstallHtml,
  renderLandingHtml,
  renderPrivacyHtml,
  renderStatusHtml,
  renderTermsHtml,
  X_HANDLE,
  X_PROFILE_URL,
} from "./public-pages.js";
import { renderTermsMarkdown } from "./terms.js";
import type { MarketSessionStatus } from "./session.js";

describe("public HTML pages", () => {
  it("renders Pitch-Master Carbon Monolith landing with Fluid Island nav, Double-Bezel Bento, and CoinGecko attribution", () => {
    const html = renderLandingHtml({
      coingeckoMode: "analyst_pro",
      session: {
        phase: "WEEKEND_GAP",
        label: "Weekend Gap",
        detail: "Wall St closed",
        tradFiOpen: false,
        solanaAlwaysOpen: true,
        etTimeLabel: "Sat 23:00 ET",
        nextTransitionIso: "2026-12-07T02:00:00.000Z",
        nextTransitionLabel: "23/5 opens",
      },
    });
    expect(html).toContain("FAIRMARK");
    expect(html).toContain("Compare Solana");
    expect(html).not.toMatch(
      /Never sign a bad mint|Every trap cut|Zero wash noise|\$27 wasted|real global price|✓ PROTECTED|Saved " \+ guardState/,
    );
    expect(html).toContain("Illustration only");
    expect(html).toContain("ANALYST PRO");
    expect(html).toContain("WEEKEND GAP");
    expect(html).toContain("Data by Coingecko API");
    expect(html).toContain('href="https://www.coingecko.com/en/api"');
    expect(html).toContain("og-github-1280x640.png");
    expect(html).toContain('id="live-bento"');
    expect(html).toContain('id="guard-toggle"');
    expect(html).toContain("/assets/seeker-home.png");
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
    expect(html).toContain('href="/install"');
    expect(html).toMatch(
      /<a href="https:\/\/github\.com\/fairmarktrade\/fairmark"><svg width="14"/,
    );
    expect(X_HANDLE).toBe("fairmark_trade");
    expect(html).toContain(`href="${X_PROFILE_URL}" rel="me"`);
    expect(html).toContain(`<span>X / @${X_HANDLE}</span>`);
    expect(html).toContain(`<meta name="twitter:site" content="@${X_HANDLE}" />`);
    expect(PUBLIC_ASSET_FILES.has("seeker-home.png")).toBe(true);
  });

  it("renders the install page with the dApp Store deep link and an APK fallback", () => {
    const html = renderInstallHtml();
    expect(DAPP_STORE_PACKAGE).toBe("com.fairmark.seeker");
    expect(DAPP_STORE_DEEP_LINK).toBe("solanadappstore://details?id=com.fairmark.seeker");
    expect(html).toContain(`href="${DAPP_STORE_DEEP_LINK}"`);
    expect(html).toContain(`href="${APK_RELEASE_URL}"`);
    expect(html).toContain("Open in dApp Store");
    expect(html).toMatch(/<main[^>]*>[\s\S]*?href="\/terms"[\s\S]*?Open in dApp Store/);
    expect(html).toContain('<a href="/install" class="active">Install</a>');
    expect(html).toContain("Data by Coingecko API");
    expect(html).toContain('href="/privacy"');
  });

  it("sends Android visitors straight to the dApp Store and everyone else to /install", () => {
    const session: MarketSessionStatus = {
      phase: "US_REGULAR",
      label: "US Regular",
      detail: "Wall St open",
      tradFiOpen: true,
      solanaAlwaysOpen: true,
      etTimeLabel: "Tue 10:00 ET",
      nextTransitionIso: "2026-12-08T21:00:00.000Z",
      nextTransitionLabel: "close",
    };
    const android = renderLandingHtml({ coingeckoMode: "analyst_pro", session, isAndroid: true });
    expect(android).toContain(`<a class="cta-pill lime" href="${DAPP_STORE_DEEP_LINK}">`);
    expect(android).toContain("Install on Seeker");
    expect(android).toContain("Sideload the signed APK");

    const desktop = renderLandingHtml({ coingeckoMode: "analyst_pro", session, isAndroid: false });
    expect(desktop).not.toContain(`href="${DAPP_STORE_DEEP_LINK}"`);
    expect(desktop).toContain('<a class="cta-pill lime" href="/install">');
    expect(desktop).toContain("Get it on Seeker");
  });

  it("renders non-custodial Privacy Policy and Terms of Use pages", () => {
    const privacy = renderPrivacyHtml();
    expect(privacy).toContain("Privacy Policy");
    expect(privacy).toContain("com.fairmark.seeker");
    expect(privacy).toContain("never creates, requests, transmits, or stores private keys");
    expect(privacy).toContain("Data by Coingecko API");
    expect(privacy).toContain("in-memory cache");
    expect(privacy).not.toContain("processed transiently and never stored");

    const terms = renderTermsHtml();
    expect(terms).toContain("Terms of Use");
    expect(terms).toContain("Not Financial Advice");
    expect(terms).toContain("All Rights Reserved");
    expect(terms).toContain("Data by Coingecko API");
  });

  it("distinguishes free checks from wallet-approved mainnet swaps and their costs", () => {
    const terms = renderTermsHtml();
    for (const text of [
      "/check",
      "no fee for individual order checks",
      "Solana mainnet",
      "exact input",
      "unsigned transaction",
      "slippage",
      "10 basis points (0.10%)",
      "USDC input",
      "USDC output",
      "protocol treasury",
      "account rent",
      "no subscription",
    ])
      expect(terms.includes(text), text).toBe(true);
  });

  it("discloses wallet data flows and local receipts in both privacy copies", () => {
    const source = readFileSync(new URL("../../../../PRIVACY.md", import.meta.url), "utf8");
    for (const privacy of [source, renderPrivacyHtml()]) {
      for (const text of [
        "Wallet Standard",
        "WalletConnect",
        "profit or loss",
        "recent Jupiter swaps",
        "Solana RPC",
        "simulation",
        "transaction signatures, quoted amounts and timestamps",
        "Clear site data",
        "revenue memo",
      ])
        expect(privacy.includes(text), text).toBe(true);
      expect(privacy).not.toMatch(/exclusively inside your Seeker/i);
    }
  });

  it("publishes every versioned clause from TERMS.md with navigable anchors", () => {
    const source = readFileSync(new URL("../../../../TERMS.md", import.meta.url), "utf8");
    const html = renderTermsHtml();
    expect(renderTermsMarkdown()).toBe(source);
    const plain = html
      .replace(/<[^>]*>/g, "")
      .replaceAll("&amp;", "&")
      .replaceAll("&#39;", "'")
      .replaceAll("&quot;", '"');
    for (const paragraph of source.split("\n\n").map((p) => p.trim())) {
      if (!paragraph || paragraph.startsWith("# ") || paragraph.startsWith("[")) continue;
      expect(plain.includes(paragraph.replace(/^## /, "")), paragraph).toBe(true);
    }
    const ids = [...html.matchAll(/<section id="([^"]+)"/g)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThanOrEqual(15);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(html).toContain('href="#' + id + '"');
    for (const text of [
      'href="/terms.md"',
      'href="mailto:code@chainsona.dev"',
      'href="/privacy"',
      'href="https://www.coingecko.com/en/api_terms"',
      "not a guarantee",
      "checkedAt",
      "gross negligence",
      "Business users only",
      "mandatory consumer",
      "reimbursement",
      "CoinGecko API is the property of CoinGecko",
      "responsibility and liability",
      "blockchain",
      "Jupiter",
      "concentrated liquidity",
      "sanctions",
      "suspension",
    ])
      expect(html.includes(text), text).toBe(true);
    expect(html).not.toMatch(/provides real-time|exclusive jurisdiction|waive all|TODO|\[insert/i);
  });

  it("renders a human status page and links it from the footer instead of /health", () => {
    const html = renderStatusHtml({
      coingeckoMode: "analyst_pro",
      session: {
        phase: "EXTENDED_23_5",
        label: "23/5 Overnight",
        detail: "Off-hours 23/5 session",
        tradFiOpen: true,
        solanaAlwaysOpen: true,
        etTimeLabel: "Tue 06:28 ET",
        nextTransitionIso: "2026-12-08T14:30:00.000Z",
        nextTransitionLabel: "US cash open",
      },
      cache: { entries: 68, hits: 80, misses: 135 },
      uptimeSeconds: 11_400,
    });
    expect(html).toContain("All systems operational");
    expect(html).toContain("Analyst Pro");
    expect(html).toContain("23/5 Overnight");
    expect(html).toContain("37% hit rate over 215 requests");
    expect(html).toContain("3h 10m");
    expect(html).toContain('<a href="/status">Status</a>');
    expect(html).not.toContain('<a href="/health">/health</a>');
    expect(html).toContain('href="/health"');
  });
});
