import fs from "node:fs";
import path from "node:path";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { CoinGeckoClient } from "./lib/coingecko.js";
import { reconcileRwaMarket } from "./lib/consensus.js";
import { registerOrderRoutes } from "./lib/order-routes.js";
import { registerCrawlerRoutes } from "./lib/crawler-routes.js";
import { loadTradingMarket } from "./lib/trading-market.js";
import { buildPreflight } from "./lib/preflight.js";
import { readPublicAsset, renderInstallHtml, renderLandingHtml, renderPrivacyHtml, renderStatusHtml, renderTermsHtml } from "./lib/public-pages.js";
import { resolveSharedTextToRwa } from "./lib/resolver.js";
import { getMarketSessionStatus } from "./lib/session.js";
import { lookupSeekerIdentity, SKR_MINT } from "./lib/solana.js";
import { renderTermsMarkdown, TERMS_VERSION } from "./lib/terms.js";
import { registerTerminal } from "./lib/terminal-routes.js";
import { registerTradeRoutes } from "./lib/trade-routes.js";
import { publicKey } from "./lib/execution.js";
import { registerSwapRoutes } from "./lib/swap-routes.js";
import { attachStakedSkrToBalances } from "./lib/wallet-balances.js";

function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    const eq = trimmed && !trimmed.startsWith("#") ? trimmed.indexOf("=") : -1;
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k] && v) process.env[k] = v;
  }
}
loadLocalEnv();

const cg = new CoinGeckoClient();
const app = new Hono();

const publicCors = cors();
app.use("*", (c, next) => c.req.path === "/api/terminal" ? next() : publicCors(c, next));

const FEATURED_WIDGET_IDS = ["nvidia", "gold", "tesla", "circle-internet-group", "spacex"];
const COMPUTED_DISCLAIMER =
  "Consensus marks, mint rankings, and risk labels are computed by FairMark from Coingecko API data.";

registerTerminal(app);
registerCrawlerRoutes(app);
app.get("/seeker", (c) => {
  const isAndroid = /android/i.test(c.req.header("user-agent") ?? "");
  c.header("vary", "User-Agent");
  return c.html(
    renderLandingHtml({ coingeckoMode: cg.getMode(), session: getMarketSessionStatus(), isAndroid })
  );
});
app.get("/install", (c) => c.html(renderInstallHtml()));
app.get("/status", (c) =>
  c.html(
    renderStatusHtml({
      coingeckoMode: cg.getMode(),
      session: getMarketSessionStatus(),
      cache: cg.cacheStats(),
      uptimeSeconds: Math.round(process.uptime()),
    })
  )
);
app.get("/privacy", (c) => c.html(renderPrivacyHtml()));
app.get("/terms", (c) => {
  c.header("Cache-Control", "no-cache");
  return c.html(renderTermsHtml());
});
app.get("/terms.md", (c) => c.body(renderTermsMarkdown(), 200, {
  "Content-Type": "text/markdown; charset=utf-8",
  "Content-Disposition": `attachment; filename="FairMark-Terms-${TERMS_VERSION}.md"`,
  "Cache-Control": "no-cache",
}));
app.get("/assets/:file", (c) => readPublicAsset(c.req.param("file")) ?? c.notFound());

app.get("/health", (c) =>
  c.json({
    ok: true,
    service: "fairmark-api",
    coingeckoMode: cg.getMode(),
    session: getMarketSessionStatus(),
    cache: cg.cacheStats(),
    attribution: "Data by Coingecko API",
    computedDisclaimer: COMPUTED_DISCLAIMER,
  })
);

app.get("/api/markets", async (c) => {
  const q = (c.req.query("q") || "").trim().toLowerCase();
  const assetType = (c.req.query("type") || "all").toLowerCase();
  try {
    const markets = await cg.getRwaMarkets(80, 1);
    const filtered = markets.filter((m) => {
      if (assetType !== "all" && m.asset_type?.toLowerCase() !== assetType) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.symbol.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
      );
    });

    return c.json({
      session: getMarketSessionStatus(),
      coingeckoMode: cg.getMode(),
      count: filtered.length,
      markets: filtered.map((m) => ({
        id: m.id,
        symbol: m.symbol.toUpperCase(),
        name: m.name,
        assetType: m.asset_type,
        image: m.image ?? null,
        priceUsd: m.tokenized_market_data?.current_price ?? null,
        marketCapUsd: m.tokenized_market_data?.market_cap ?? null,
        volume24hUsd: m.tokenized_market_data?.total_volume ?? null,
        change24hPct: m.tokenized_market_data?.price_change_percentage_24h ?? null,
        lastUpdated: m.tokenized_market_data?.last_updated ?? null,
      })),
      attribution: "Data by Coingecko API",
      computedDisclaimer: COMPUTED_DISCLAIMER,
    });
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : "Failed to fetch RWA markets" }, 502);
  }
});

async function buildRwaReconciliation(id: string) {
  const [detail, derivatives, chart] = await Promise.all([
    cg.getRwaDetail(id),
    cg.getRwaDerivatives(id).catch(() => []),
    cg.getRwaChart(id, 7).catch(() => []),
  ]);

  const tokens = detail.tokens ?? [];
  const solanaTokens = tokens.filter(
    (t) => typeof t.platforms?.solana === "string" && t.platforms.solana.trim().length > 20
  );
  const solanaMints = solanaTokens.map((t) => t.platforms!.solana.trim());
  const solanaCoinIds = solanaTokens.map((t) => t.id);

  const [onchainByMint, perTokenMarkets, securityByMint] = await Promise.all([
    cg.getSolanaMintOnchainMetrics(solanaMints).catch(() => ({} as Awaited<ReturnType<typeof cg.getSolanaMintOnchainMetrics>>)),
    cg.getCoinMarketsByIds(solanaCoinIds).catch(() => ({} as Awaited<ReturnType<typeof cg.getCoinMarketsByIds>>)),
    cg.getSolanaTokenSecurity(solanaMints).catch(() => ({} as Awaited<ReturnType<typeof cg.getSolanaTokenSecurity>>)),
  ]);

  const enrichedTokens = tokens.map((t) => {
    const mkt = perTokenMarkets[t.id];
    if (!mkt) return t;
    return {
      ...t,
      tokenized_market_data: {
        current_price: mkt.current_price ?? t.tokenized_market_data?.current_price ?? null,
        market_cap: mkt.market_cap ?? t.tokenized_market_data?.market_cap ?? null,
        total_volume: mkt.total_volume ?? t.tokenized_market_data?.total_volume ?? null,
        price_change_percentage_24h:
          mkt.price_change_percentage_24h ??
          t.tokenized_market_data?.price_change_percentage_24h ??
          null,
      },
    };
  });

  const rawReconciliation = reconcileRwaMarket({
    rwaName: detail.name,
    rwaSymbol: detail.symbol,
    aggregateTokenizedPriceUsd: detail.tokenized_market_data?.current_price ?? null,
    derivatives,
    tokens: enrichedTokens,
    onchainByMint,
  });

  const solanaMintsWithSecurity = rawReconciliation.solanaMints.map((m) => ({
    ...m,
    security: securityByMint[m.solanaMint] ?? null,
  }));
  const reconciliation = {
    ...rawReconciliation,
    solanaMints: solanaMintsWithSecurity,
    bestSolanaMint:
      solanaMintsWithSecurity.find(
        (m) => m.solanaMint === rawReconciliation.bestSolanaMint?.solanaMint
      ) ?? rawReconciliation.bestSolanaMint,
  };

  const img =
    typeof detail.image === "string"
      ? detail.image
      : detail.image?.large ?? detail.image?.small ?? null;

  return {
    id: detail.id,
    symbol: detail.symbol.toUpperCase(),
    name: detail.name,
    assetType: detail.asset_type,
    image: img,
    session: getMarketSessionStatus(),
    coingeckoMode: cg.getMode(),
    tokenizedSummary: {
      currentPriceUsd: detail.tokenized_market_data?.current_price ?? null,
      marketCapUsd: detail.tokenized_market_data?.market_cap ?? null,
      volume24hUsd: detail.tokenized_market_data?.total_volume ?? null,
      change24hPct: detail.tokenized_market_data?.price_change_percentage_24h ?? null,
      lastUpdated: detail.tokenized_market_data?.last_updated ?? null,
    },
    reconciliation,
    sparkline: chart.slice(-36).map(([ts, price]) => ({ ts, price })),
    methodologyNote:
      "Global Consensus Mark uses an OI-weighted trimmed median across healthy active CoinGecko derivative venues. Basis is recomputed directly from (mark - index) / index rather than displaying raw venue basis fields.",
    attribution: "Data by Coingecko API",
    computedDisclaimer: COMPUTED_DISCLAIMER,
  };
}

/** Optional USD notional; when present the response carries a size-aware preflight verdict. */
const preflightSizeSchema = z.coerce.number().positive().max(10_000_000);

app.get("/api/rwa/:id", async (c) => {
  const id = c.req.param("id");
  const size = c.req.query("size");
  const parsed = size === undefined ? null : preflightSizeSchema.safeParse(size);
  if (parsed && !parsed.success) return c.json({ error: "size must be a positive USD notional" }, 400);
  try {
    const payload = await buildRwaReconciliation(id);
    if (!parsed) return c.json(payload);
    const notional = parsed.data;
    return c.json({
      ...payload,
      preflight: buildPreflight(payload.reconciliation, {
        sizeUsd: notional,
        mint: c.req.query("mint"),
      }),
    });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : `Failed to load RWA ${id}` },
      502
    );
  }
});

app.get("/api/resolve", async (c) => {
  const text = (c.req.query("text") || "").trim();
  if (!text) {
    return c.json({ error: "Missing text query parameter" }, 400);
  }
  try {
    const catalog = await cg.getRwaList().catch(async () => {
      const markets = await cg.getRwaMarkets(80, 1).catch(() => []);
      return markets.map((m) => ({
        id: m.id,
        symbol: m.symbol,
        name: m.name,
        asset_type: m.asset_type,
      }));
    });
    let resolved = resolveSharedTextToRwa(text, catalog);
    if (!resolved.matchedRwa && resolved.extractedMint) {
      const tokenMeta = await cg.getSolanaTokenIdentity(resolved.extractedMint).catch(() => null);
      if (tokenMeta) {
        const metaQuery = [tokenMeta.symbol, tokenMeta.name, tokenMeta.coingeckoCoinId]
          .filter(Boolean)
          .join(" ");
        const byMeta = resolveSharedTextToRwa(metaQuery, catalog);
        if (byMeta.matchedRwa) {
          resolved = {
            ...byMeta,
            rawInput: text,
            extractedMint: resolved.extractedMint,
            extractedTicker: tokenMeta.symbol?.toUpperCase() ?? byMeta.extractedTicker,
          };
        }
      }
    }
    return c.json({
      ...resolved,
      attribution: "Data by Coingecko API",
      computedDisclaimer: COMPUTED_DISCLAIMER,
    });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : "Resolution failed" },
      502
    );
  }
});

app.get("/api/widget/summary", async (c) => {
  const rawIds = (c.req.query("ids") || FEATURED_WIDGET_IDS.join(","))
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 6);

  const settled = await Promise.allSettled(rawIds.map((id) => buildRwaReconciliation(id)));
  const items: Array<Record<string, unknown>> = [];
  for (const res of settled) {
    if (res.status !== "fulfilled") continue;
    const data = res.value;
    if (data.reconciliation.healthyVenueCount === 0 && !data.reconciliation.bestSolanaMint) {
      continue;
    }
    const best = data.reconciliation.bestSolanaMint;
    const pricedMints = data.reconciliation.solanaMints.filter(
      (m) => m.bpsVsConsensus !== null && Math.abs(m.bpsVsConsensus) <= 3900
    );
    const worst = pricedMints.reduce<(typeof pricedMints)[number] | null>(
      (acc, m) =>
        acc === null || (m.bpsVsConsensus ?? -Infinity) > (acc.bpsVsConsensus ?? -Infinity)
          ? m
          : acc,
      null
    );
    const bestBps = best?.bpsVsConsensus ?? null;
    const worstBps = worst && worst.solanaMint !== best?.solanaMint ? worst.bpsVsConsensus : null;
    const savingsPer100Usd =
      bestBps !== null && worstBps !== null && worstBps > bestBps
        ? Math.round(((worstBps - bestBps) / 10_000) * 100 * 100) / 100
        : null;
    items.push({
      id: data.id,
      symbol: data.symbol,
      name: data.name,
      image: data.image ?? null,
      consensusMarkUsd: data.reconciliation.consensusMarkUsd,
      dispersionPct: data.reconciliation.dispersionPct,
      venueCount: data.reconciliation.healthyVenueCount,
      change24hPct: data.tokenizedSummary.change24hPct,
      volume24hUsd: data.tokenizedSummary.volume24hUsd,
      minHealthyVenueUsd: data.reconciliation.minHealthyVenueUsd,
      maxHealthyVenueUsd: data.reconciliation.maxHealthyVenueUsd,
      bestMintSymbol: best?.symbol ?? null,
      bestMintIssuer: best?.issuerName ?? null,
      bestMintBps: bestBps,
      bestMintPriceUsd: best?.priceUsd ?? null,
      bestMintAddress: best?.solanaMint ?? null,
      worstMintSymbol: worst && worst.solanaMint !== best?.solanaMint ? worst.symbol : null,
      worstMintBps: worstBps,
      savingsPer100Usd,
      sparkline: data.sparkline.slice(-24),
    });
  }

  return c.json({
    session: getMarketSessionStatus(),
    updatedAt: new Date().toISOString(),
    items,
    attribution: "Data by Coingecko API",
    computedDisclaimer: COMPUTED_DISCLAIMER,
  });
});

app.get("/api/identity/:address", async (c) => {
  const wallet = c.req.param("address");
  c.header("Cache-Control", "private, no-store");
  if (!publicKey.safeParse(wallet).success) return c.json({ error: "Invalid address" }, 400);
  const { sgtMints: _sgtMints, ...identity } = await lookupSeekerIdentity(wallet);
  return c.json(identity);
});

app.get("/api/wallet/:address/rwas", async (c) => {
  const wallet = c.req.param("address");
  c.header("Cache-Control", "private, no-store");
  if (!publicKey.safeParse(wallet).success) return c.json({ error: "Invalid address" }, 400);
  const [walletData, rawIdentity] = await Promise.all([
    cg.getSolanaWalletBalances(wallet),
    lookupSeekerIdentity(wallet),
  ]);
  const { sgtMints, ...identity } = rawIdentity;
  const sgtSet = new Set(sgtMints);
  const { hiddenMints, hiddenTokenCount: _rawHidden, ...publicWalletData } = walletData;
  const hiddenTokenCount = hiddenMints.filter((m) => !sgtSet.has(m)).length;
  const merged = await attachStakedSkrToBalances({
    balances: publicWalletData.balances,
    skrStakedBalance: identity.skrStakedBalance,
    skrUnstakingBalance: identity.skrUnstakingBalance,
    fetchSkrMeta: async () => (await cg.getSolanaTokenMeta([SKR_MINT]))[SKR_MINT] ?? null,
  });

  return c.json({
    wallet,
    identity,
    coingeckoMode: cg.getMode(),
    ...publicWalletData,
    note: publicWalletData.note ? "Wallet coverage unavailable." : undefined,
    available: publicWalletData.available || merged.balances.length > 0,
    balances: merged.balances,
    totalValueUsd: merged.totalValueUsd,
    hiddenTokenCount,
    attribution: "Data by Coingecko API",
    computedDisclaimer: COMPUTED_DISCLAIMER,
  });
});

registerSwapRoutes(app);
const trading = new CoinGeckoClient({ trading: true });
registerTradeRoutes(app, (id, mint) => loadTradingMarket(trading, id, mint));
registerOrderRoutes(app, (id, mint) => loadTradingMarket(trading, id, mint));

const port = Number(process.env.PORT || 8789);
serve({ fetch: app.fetch, port, hostname: "0.0.0.0" }, (info) => {
  console.log(
    `[fairmark-api] listening on http://0.0.0.0:${info.port} (coingecko=${cg.getMode()})`
  );
  // Warm featured Home cockpit RWAs once on startup; refresh lazily via TTL cache to preserve CoinGecko Analyst quota
  void Promise.allSettled([
    cg.getRwaMarkets(80, 1),
    ...FEATURED_WIDGET_IDS.map((id) => buildRwaReconciliation(id)),
  ]);
});
