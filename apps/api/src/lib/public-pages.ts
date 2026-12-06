import fs from "node:fs";
import path from "node:path";
import { renderBentoShowcase } from "./landing-bento.js";
import { LANDING_SCRIPT } from "./landing-script.js";
import { LANDING_CSS } from "./landing-styles.js";
import type { MarketSessionStatus } from "./session.js";

export const PUBLIC_ASSET_FILES = new Set([
  "favicon.png",
  "og-github-1280x640.png",
  "seeker-home.png",
  "seeker-nvda-consensus.png",
  "seeker-nvda-execution.png",
  "seeker-nvda-traps.png",
  "seeker-pass.png",
]);

export function readPublicAsset(rawName: string): Response | null {
  const file = path.basename(rawName);
  if (!PUBLIC_ASSET_FILES.has(file)) return null;
  const full = path.resolve(process.cwd(), "public/assets", file);
  if (!fs.existsSync(full)) return null;
  return new Response(fs.readFileSync(full), {
    headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
  });
}

const FM_MARK_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14l-2.2 4H9.4v3.4h7.2l-2 3.8H9.4V21H5V3z" fill="#FFFFFF"/><circle cx="17.8" cy="17.8" r="2.6" fill="#D4FF00"/></svg>`;
const CG_MARK_SVG = `<svg width="17" height="17" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#FFE866"/><path d="M16 54c1-13 5-25 13-32 7-6 18-5 22 1 3 5 1 11-5 14-5 2-10 2-13 5-2 3-3 8-4 13z" fill="#4BCC00"/><path d="M29 22c-6 4-10 13-11 26l4 2c2-11 6-18 11-22 3-2 7-3 10-3-4-4-10-5-14-3z" fill="#35AF00"/><circle cx="37" cy="27" r="4.2" fill="#FFFFFF"/><circle cx="38.2" cy="26.6" r="2.1" fill="#0D1217"/></svg>`;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderShell(opts: {
  title: string;
  description: string;
  activePath: "/" | "/privacy" | "/terms";
  body: string;
  session?: MarketSessionStatus;
  script?: string;
}): string {
  const navItem = (href: string, label: string, active: boolean, extra = "") =>
    `<a href="${href}" class="${[active ? "active" : "", extra].filter(Boolean).join(" ")}">${label}</a>`;
  const isGap = opts.session && (opts.session.phase === "WEEKEND_GAP" || opts.session.phase === "DAILY_PAUSE");
  const statusHtml = opts.session
    ? `<span class="island-sep"></span><span class="island-status"><span class="pulse-dot${isGap ? " amber" : ""}"></span><span>${escapeHtml(opts.session.label.toUpperCase())}</span><span id="nav-clock" data-iso="${escapeHtml(opts.session.nextTransitionIso ?? "")}">${escapeHtml(opts.session.etTimeLabel)}</span></span>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}" />
  <meta name="theme-color" content="#000000" />
  <link rel="icon" type="image/png" href="/assets/favicon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(opts.title)}" />
  <meta property="og:description" content="${escapeHtml(opts.description)}" />
  <meta property="og:image" content="https://fairmark.maikers.com/assets/og-github-1280x640.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="https://fairmark.maikers.com/assets/og-github-1280x640.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet" />
  <style>${LANDING_CSS}</style>
</head>
<body>
  <div class="bg-atmo" aria-hidden="true"></div>
  <div class="bg-grain" aria-hidden="true"></div>
  <div class="page">
    <div class="island-wrap">
      <header class="island-nav">
        <a class="brand" href="/">${FM_MARK_SVG}<span>FAIRMARK</span></a>
        ${statusHtml}
        <span class="island-sep"></span>
        <nav class="island-links">
          ${navItem("/#live-bento", "Live Proof", false, "hide-sm")}
          ${navItem("/health", "API", false, "hide-sm")}
          ${navItem("/privacy", "Privacy", opts.activePath === "/privacy")}
          ${navItem("/terms", "Terms", opts.activePath === "/terms")}
        </nav>
        <a class="cta-pill white sm" href="https://github.com/MaikersHQ/fairmark/releases/tag/v1.0.0">
          <span>APK</span><span class="cta-orb">↗</span>
        </a>
      </header>
    </div>
    ${opts.body}
    <footer>
      <div class="foot-inner">
        <span>Data by Coingecko API · Consensus marks, mint rankings, and risk labels are computed by FairMark.</span>
        <div class="foot-links">
          <a href="/health">/health</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Use</a>
          <a href="https://github.com/MaikersHQ/fairmark">GitHub / Source</a>
        </div>
      </div>
    </footer>
  </div>
  ${opts.script ? `<script>${opts.script}</script>` : ""}
</body>
</html>`;
}

export function renderLandingHtml(params: {
  coingeckoMode: string;
  session: MarketSessionStatus;
}): string {
  const modeText = params.coingeckoMode === "analyst_pro" ? "ANALYST PRO" : params.coingeckoMode.toUpperCase();
  const body = `
    <main>
      <section class="hero">
        <div class="wrap">
          <div class="hero-grid">
            <div>
              <div class="eyebrow">
                ${CG_MARK_SVG}
                <span style="color:var(--ink)">coingecko</span>
                <span class="api-chip">API</span>
                <span>· ${escapeHtml(modeText)}</span>
              </div>
              <h1 class="hero-h1">Stop overpaying for <span class="lime">Solana stocks.</span></h1>
              <p class="hero-lead">
                Same ticker. Four Solana mints. Up to <strong>$27 wasted per $100</strong> while Wall Street sleeps.
                See the real global price—and the cheapest mint—before you tap swap on Seeker.
              </p>
              <div class="cta-row">
                <a class="cta-pill lime" href="https://github.com/MaikersHQ/fairmark/releases/tag/v1.0.0">
                  <span>Get Seeker APK (v1.0.0)</span><span class="cta-orb">↗</span>
                </a>
                <a class="cta-pill ghost" href="#live-bento">
                  <span>Check live spreads</span><span class="cta-orb">↓</span>
                </a>
              </div>
              <div id="hero-tape" class="hero-tape" aria-label="Live consensus spreads">
                <span class="tape-chip"><strong>NVDA</strong> syncing live…</span>
                <span class="tape-chip"><strong>GOLD</strong> syncing…</span>
                <span class="tape-chip"><strong>TSLA</strong> syncing…</span>
              </div>
            </div>

            <div class="device-stage">
              <div class="seeker-shell">
                <div class="seeker-screen">
                  <img id="seeker-img" src="/assets/seeker-home.png" alt="FairMark native app running on physical Solana Seeker" />
                </div>
              </div>
              <div class="float-proof">
                <span class="float-k">LIVE DISLOCATION · COINGECKO API</span>
                <span id="float-proof-val" class="float-v">NVDA · Syncing spread…</span>
              </div>
              <div class="screen-pills" role="tablist" aria-label="Physical Seeker app screens">
                <button type="button" class="screen-pill active" data-screen="/assets/seeker-home.png">Home</button>
                <button type="button" class="screen-pill" data-screen="/assets/seeker-nvda-consensus.png">Consensus</button>
                <button type="button" class="screen-pill" data-screen="/assets/seeker-nvda-execution.png">TradeSheet</button>
                <button type="button" class="screen-pill" data-screen="/assets/seeker-nvda-traps.png">Traps</button>
                <button type="button" class="screen-pill" data-screen="/assets/seeker-pass.png">Seeker Pass</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      ${renderBentoShowcase()}

      <section class="section">
        <div class="wrap">
          <div class="bezel reveal">
            <div class="bezel-core closing-core">
              <div class="eyebrow" style="margin:0">42 MB · ARM64-V8A · SOLANA SEEKER</div>
              <h2>One tap before every swap.</h2>
              <p class="sec-sub">Install FairMark v1.0.0 on your Seeker—or audit the live source-available proxy.</p>
              <div class="cta-row" style="margin-top:8px;justify-content:center">
                <a class="cta-pill lime" href="https://github.com/MaikersHQ/fairmark/releases/tag/v1.0.0">
                  <span>Download Seeker APK</span><span class="cta-orb">↗</span>
                </a>
                <a class="cta-pill ghost" href="https://github.com/MaikersHQ/fairmark">
                  <span>Inspect GitHub Repo</span><span class="cta-orb">↗</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>`;

  return renderShell({
    title: "FairMark — Stop Overpaying for Solana Stocks",
    description:
      "Same ticker, four Solana mints, up to $27 wasted per $100 off-hours. Compare against 70+ global venues and swap via Seeker Seed Vault. Data by Coingecko API.",
    activePath: "/",
    session: params.session,
    body,
    script: LANDING_SCRIPT,
  });
}

export function renderPrivacyHtml(): string {
  const body = `
    <main class="wrap-narrow legal-wrap">
      <div class="eyebrow">LEGAL · COM.FAIRMARK.SEEKER</div>
      <h1>Privacy Policy</h1>
      <p><strong>Last updated:</strong> December 6, 2026 · <strong>Publisher:</strong> MaikersHQ (<code>com.fairmark.seeker</code>)</p>
      <div class="bezel" style="margin:22px 0">
        <div class="bezel-core" style="padding:22px 24px">
          <h2 style="margin-top:0">1. Non-Custodial Architecture</h2>
          <p style="margin-bottom:0">FairMark never creates, requests, transmits, or stores private keys, seed phrases, or Seed Vault credentials. All transaction signing occurs exclusively inside your Seeker Seed Vault or Mobile Wallet Adapter (MWA) wallet app after explicit approval.</p>
        </div>
      </div>
      <h2>2. Information We Do Not Collect</h2>
      <ul>
        <li>No user accounts, sign-ups, emails, phone numbers, or KYC records.</li>
        <li>No third-party ad networks, behavioral analytics SDKs, or user-tracking telemetry.</li>
        <li>No persistent server-side database of user wallet addresses, watchlists, or trade history.</li>
      </ul>
      <h2>3. Local On-Device Storage</h2>
      <p>Preferences (selected Solana cluster, custom proxy URL, pinned watchlist tickers, local Consensus Proof signatures, and Android Home Widget snapshots) remain strictly on your device and are erased when you clear app storage or uninstall FairMark.</p>
      <h2>4. Network Requests &amp; Third-Party Services</h2>
      <ul>
        <li><strong>FairMark API Proxy (<code>fairmark.maikers.com</code>):</strong> Transiently fetches and caches public market data from <strong>CoinGecko API</strong>, public Solana RPC state (<code>.skr</code> domains, SGT ownership, liquid &amp; staked SKR balances), and <strong>Jupiter</strong> quotes/unsigned swap payloads. Public wallet addresses sent for portfolio or swap queries are processed transiently and never stored.</li>
        <li><strong>Cloudflare Edge:</strong> Provides HTTPS/TLS termination and DDoS mitigation for <code>fairmark.maikers.com</code>.</li>
        <li><strong>Solana Blockchain:</strong> Signed transactions and Memo attestations you approve are broadcast to the public Solana network and are permanently visible on-chain.</li>
      </ul>
      <h2>5. Children's Privacy &amp; Contact</h2>
      <p>FairMark is intended for users aged 18+. For privacy questions, open an issue at <a style="color:var(--cyan)" href="https://github.com/MaikersHQ/fairmark">github.com/MaikersHQ/fairmark</a> or use the support contact listed on our Solana dApp Store listing.</p>
    </main>`;

  return renderShell({
    title: "Privacy Policy — FairMark",
    description: "Privacy Policy for FairMark (com.fairmark.seeker) by MaikersHQ.",
    activePath: "/privacy",
    body,
  });
}

export function renderTermsHtml(): string {
  const body = `
    <main class="wrap-narrow legal-wrap">
      <div class="eyebrow">LEGAL · COM.FAIRMARK.SEEKER</div>
      <h1>Terms of Use</h1>
      <p><strong>Last updated:</strong> December 6, 2026 · <strong>Publisher:</strong> MaikersHQ (<code>com.fairmark.seeker</code>)</p>
      <div class="bezel" style="margin:22px 0">
        <div class="bezel-core" style="padding:22px 24px">
          <h2 style="margin-top:0">1. Informational Tool — Not Financial Advice</h2>
          <p style="margin-bottom:0">FairMark provides real-time tokenized RWA market reconciliation and pre-trade spread analysis. Nothing in FairMark constitutes financial, investment, legal, or tax advice or an offer to buy or sell any asset.</p>
        </div>
      </div>
      <h2>2. Data Attribution &amp; Computed Metrics</h2>
      <p>Underlying market prices, derivatives open interest, on-chain liquidity, token security attributes, and wallet balances are sourced from <strong>CoinGecko API</strong> (<code>Data by Coingecko API</code>) and public Solana RPC nodes. Global Consensus Marks, Solana Mint Rankings, Basis Recomputations, Fake-OI Trap Exclusions, Savings Estimates, and Risk Labels are computed by FairMark and may be delayed or incomplete during network disruptions.</p>
      <h2>3. Non-Custodial Execution &amp; Irreversibility</h2>
      <p>FairMark does not custody assets or act as a broker or exchange. Swaps are routed through third-party aggregators (such as Jupiter) and executed directly on Solana only after you explicitly sign them in your wallet. Blockchain transactions are irreversible; verify mint addresses, slippage, and liquidity before signing.</p>
      <h2>4. Jurisdictional Responsibility &amp; Warranty Disclaimer</h2>
      <p>You are responsible for ensuring compliance with local laws regarding tokenized securities and digital assets. FairMark is proprietary source-available software (All Rights Reserved) provided <strong>AS IS</strong> without warranty of any kind.</p>
    </main>`;

  return renderShell({
    title: "Terms of Use — FairMark",
    description: "Terms of Use and Risk Disclaimer for FairMark (com.fairmark.seeker) by MaikersHQ.",
    activePath: "/terms",
    body,
  });
}
