import type { Context, Hono } from "hono";

/** Canonical public origin used by FairMark crawler and agent discovery documents. */
export const SITE_ORIGIN = "https://fairmark.trade";

const PUBLIC_CACHE = "public, max-age=3600, s-maxage=3600";

const SITEMAP_PATHS = [
  "/",
  "/developers",
  "/seeker",
  "/install",
  "/status",
  "/privacy",
  "/terms",
  "/openapi.json",
  "/llms.txt",
  "/SKILL.md",
] as const;

const ROBOTS_TXT = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /api/wallet/",
  "Disallow: /api/swap/",
  "Disallow: /api/identity/",
  "",
  "User-agent: OAI-SearchBot",
  "Allow: /",
  "",
  "User-agent: PerplexityBot",
  "Allow: /",
  "",
  `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
  "",
].join("\n");

const SITEMAP_XML = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...SITEMAP_PATHS.map((p) => `  <url><loc>${SITE_ORIGIN}${p}</loc></url>`),
  "</urlset>",
  "",
].join("\n");

const LLMS_TXT = [
  "# FairMark",
  "",
  "> Pre-trade terminal and read-only order check API for tokenized stocks, ETFs, and commodities on Solana — open 24/7 including when Wall Street is closed.",
  "",
  "## What FairMark does",
  "",
  "- Computes Global Consensus Marks (OI-weighted trimmed median across healthy CoinGecko derivative venues) and compares Solana SPL tokenized-stock mints against mark and pool depth.",
  "- Evaluates size-aware adverse price impact before you sign, catching weekend and after-hours spread blowouts.",
  "- Free read-only individual checks and OpenAPI contract; web swaps carry a disclosed 10 bps USDC platform fee. Non-custodial: FairMark never accepts private keys or signed transactions.",
  "",
  "## Discovery & API",
  "",
  `- Agent skill workflow: ${SITE_ORIGIN}/SKILL.md`,
  `- OpenAPI contract (\`GET /openapi.json\`): ${SITE_ORIGIN}/openapi.json`,
  `- Developer docs: ${SITE_ORIGIN}/developers`,
  "- `POST /api/v1/check` — deterministic pre-trade impact and limit check (`market`, `side`, `sizeUsd`, `feeBps`, `limitBps`, required `mint` pin on sells).",
  "- `GET /api/markets` — list supported RWA markets (`?q=`, `?type=`).",
  "- `GET /api/rwa/:id?size=<usd>&mint=<mint>` — reconciliation, Solana mint ranking, and size-aware preflight verdict (`ALLOW` / `WARN` / `BLOCK`).",
  "- `GET /api/resolve?text=<query>` — resolve a ticker, asset name, or Solana mint address to a CoinGecko RWA ID.",
  "- `GET /api/widget/summary` — featured consensus marks, dispersion, and best vs worst Solana mint spread.",
  "- `GET /health` — service health, market session status, and cache diagnostics.",
  "",
  "## Public pages",
  "",
  `- Terminal: ${SITE_ORIGIN}/`,
  `- Developers: ${SITE_ORIGIN}/developers`,
  `- Seeker Android app: ${SITE_ORIGIN}/seeker`,
  `- Install APK: ${SITE_ORIGIN}/install`,
  `- Status: ${SITE_ORIGIN}/status`,
  `- Terms: ${SITE_ORIGIN}/terms`,
  `- Privacy: ${SITE_ORIGIN}/privacy`,
  "",
].join("\n");

const SKILL_MD = [
  "---",
  "name: fairmark",
  "version: 1.0.0",
  "description: Pre-trade spread, consensus mark, and size-aware impact checks for tokenized stocks, ETFs, and commodities on Solana via fairmark.trade. Read-only checks require no auth or wallet; FairMark never accepts private keys or signed transactions.",
  `homepage: ${SITE_ORIGIN}`,
  "metadata:",
  "  api_base: /api",
  "  openapi: /openapi.json",
  "  category: finance-market-data",
  "---",
  "",
  "# FairMark agent skill",
  "",
  "Use FairMark before routing any tokenized-stock, ETF, or commodity order on Solana — especially outside regular U.S. equity hours when market-maker spreads widen.",
  "",
  "## Workflow",
  "",
  "1. Resolve an unknown ticker or Solana mint with `GET /api/resolve?text=<query>` (or browse `GET /api/markets`).",
  "2. Inspect reconciliation, active venue count, and best Solana mint with `GET /api/rwa/<id>?size=<usd>`.",
  "3. Run a deterministic pre-trade check with `POST /api/v1/check`:",
  "",
  "```bash",
  `curl -sS -X POST "${SITE_ORIGIN}/api/v1/check" \\`,
  '  -H "Content-Type: application/json" \\',
  '  -d \'{"market":"nvidia","side":"buy","sizeUsd":1000,"feeBps":10,"limitBps":100}\'',
  "```",
  "",
  "## Rules and boundaries",
  "",
  "- **Sells require an exact Solana `mint` pin.** Never guess or substitute a mint on sell checks.",
  "- Check `session` and `limitBps` before recommending execution; adverse cost is reported explicitly relative to the consensus mark.",
  "- Read-only checks are free. Prepared web swaps carry a disclosed `10 bps` USDC platform fee.",
  "- FairMark is non-custodial and never accepts private keys or signed transactions. Estimates are quotes and consensus marks, not financial advice.",
  `- Full JSON schema: ${SITE_ORIGIN}/openapi.json`,
  `- Concise endpoint index: ${SITE_ORIGIN}/llms.txt`,
  "",
].join("\n");

/** Read-only crawler and AI-agent discovery routes for FairMark. */
export function registerCrawlerRoutes(app: Hono): void {
  app.get("/robots.txt", (c) =>
    c.body(ROBOTS_TXT, 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": PUBLIC_CACHE,
    }),
  );

  app.get("/sitemap.xml", (c) =>
    c.body(SITEMAP_XML, 200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": PUBLIC_CACHE,
    }),
  );

  app.get("/llms.txt", (c) =>
    c.body(LLMS_TXT, 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": PUBLIC_CACHE,
    }),
  );

  const serveSkill = (c: Context) =>
    c.body(SKILL_MD, 200, {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": PUBLIC_CACHE,
    });

  app.get("/SKILL.md", (c) => serveSkill(c));
  app.get("/skill.md", (c) => serveSkill(c));
}
