import fs from "node:fs";
import path from "node:path";
import { renderBentoShowcase } from "./landing-bento.js";
import { LANDING_SCRIPT } from "./landing-script.js";
import { renderTermsBody } from "./terms.js";
import { LANDING_CSS } from "./landing-styles.js";
import type { MarketSessionStatus } from "./session.js";

export const PUBLIC_ASSET_FILES = new Set([
  "favicon.png",
  "wallet-phantom.svg",
  "wallet-solflare.svg",
  "wallet-backpack.svg",
  "wallet-jupiter.svg",
  "wallet-walletconnect.svg",
  "terminal-v1.png",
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
    headers: {
      "content-type": file.endsWith(".svg") ? "image/svg+xml" : "image/png",
      "x-content-type-options": "nosniff",
      "cache-control": "public, max-age=86400",
    },
  });
}

export const DAPP_STORE_PACKAGE = "com.fairmark.seeker";
export const DAPP_STORE_DEEP_LINK = `solanadappstore://details?id=${DAPP_STORE_PACKAGE}`;
export const APK_RELEASE_URL = "https://github.com/fairmarktrade/fairmark/releases/latest";
export const X_HANDLE = "fairmark_trade";
export const X_PROFILE_URL = `https://x.com/${X_HANDLE}`;

const FM_MARK_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14l-2.2 4H9.4v3.4h7.2l-2 3.8H9.4V21H5V3z" fill="#FFFFFF"/><circle cx="17.8" cy="17.8" r="2.6" fill="#D4FF00"/></svg>`;
const CG_MARK_SVG = `<svg width="17" height="17" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#FFE866"/><path d="M16 54c1-13 5-25 13-32 7-6 18-5 22 1 3 5 1 11-5 14-5 2-10 2-13 5-2 3-3 8-4 13z" fill="#4BCC00"/><path d="M29 22c-6 4-10 13-11 26l4 2c2-11 6-18 11-22 3-2 7-3 10-3-4-4-10-5-14-3z" fill="#35AF00"/><circle cx="37" cy="27" r="4.2" fill="#FFFFFF"/><circle cx="38.2" cy="26.6" r="2.1" fill="#0D1217"/></svg>`;
const GH_MARK_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>`;
const X_MARK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;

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
  activePath: "/" | "/install" | "/status" | "/privacy" | "/terms";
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
  <meta property="og:image" content="https://fairmark.trade/assets/og-github-1280x640.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@${X_HANDLE}" />
  <meta name="twitter:image" content="https://fairmark.trade/assets/og-github-1280x640.png" />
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
          ${navItem("/", "Terminal", false, "hide-sm")}
          ${navItem("/install", "Install", opts.activePath === "/install")}
          ${navItem("/developers", "API", false, "hide-sm")}
          ${navItem("/privacy", "Privacy", opts.activePath === "/privacy")}
          ${navItem("/terms", "Terms", opts.activePath === "/terms")}
        </nav>
        <a class="cta-pill white sm" href="/install">
          <span>Install</span><span class="cta-orb">↗</span>
        </a>
      </header>
    </div>
    ${opts.body}
    <footer>
      <div class="foot-inner">
        <span><a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer">Data by Coingecko API</a> · Consensus marks, mint rankings, and risk labels are computed by FairMark.</span>
        <div class="foot-links">
          <a href="/status">Status</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Use</a>
          <a href="https://github.com/fairmarktrade/fairmark">${GH_MARK_SVG}<span>GitHub / Source</span></a>
          <a href="${X_PROFILE_URL}" rel="me">${X_MARK_SVG}<span>X / @${X_HANDLE}</span></a>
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
  isAndroid?: boolean;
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
              <h1 class="hero-h1">Compare Solana <span class="lime">stock tokens.</span></h1>
              <p class="hero-lead">
                The same ticker can refer to different issuers. Compare prices, liquidity and token permissions before signing on Seeker. Estimates can be delayed and cannot guarantee savings.
              </p>
              <div class="cta-row">
                ${params.isAndroid
                  ? `<a class="cta-pill lime" href="${DAPP_STORE_DEEP_LINK}">
                  <span>Install on Seeker</span><span class="cta-orb">↗</span>
                </a>`
                  : `<a class="cta-pill lime" href="/install">
                  <span>Get it on Seeker</span><span class="cta-orb">↗</span>
                </a>`}
                <a class="cta-pill ghost" href="#live-bento">
                  <span>Check live spreads</span><span class="cta-orb">↓</span>
                </a>
              </div>
              <p class="install-notice">Before installing, review the <a href="/terms">Terms of Use</a> and <a href="/privacy">Privacy Policy</a>.</p>
              ${params.isAndroid
                ? `<p style="margin:10px 0 0;font-size:13px;color:var(--sec)">Not on Seeker? <a href="/install" style="color:var(--lime);text-decoration:none">Sideload the signed APK ↗</a></p>`
                : ""}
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
              <p class="sec-sub">FairMark is live on the Solana dApp Store—install on Seeker, or audit the live source-available proxy.</p>
              <div class="cta-row" style="margin-top:8px;justify-content:center">
                <a class="cta-pill lime" href="/install">
                  <span>Install on Seeker</span><span class="cta-orb">↗</span>
                </a>
                <a class="cta-pill ghost" href="https://github.com/fairmarktrade/fairmark">
                  <span>Inspect GitHub Repo</span><span class="cta-orb">↗</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>`;

  return renderShell({
    title: "FairMark — Compare Solana Stock Tokens",
    description:
      "Compare Solana mints with a derivatives reference and review risks before signing via Seeker Seed Vault. Data by Coingecko API.",
    activePath: "/",
    session: params.session,
    body,
    script: LANDING_SCRIPT,
  });
}

export function renderInstallHtml(): string {
  const body = `
    <main class="wrap-narrow legal-wrap">
      <div class="eyebrow">INSTALL · LIVE ON THE SOLANA DAPP STORE</div>
      <h1>Install FairMark on Seeker</h1>
      <p class="install-notice">Review the <a href="/terms">Terms of Use</a> and <a href="/privacy">Privacy Policy</a> before installation. You must be 18 or older and eligible where you live. Wallet approvals can move real funds.</p>
      <p class="sec-sub">One tap, no sideloading. FairMark ships from the Solana dApp Store as <code>${DAPP_STORE_PACKAGE}</code>.</p>

      <div class="bezel" style="margin:22px 0">
        <div class="bezel-core" style="padding:22px 24px">
          <h2 style="margin-top:0">1. On your Seeker</h2>
          <p>Tap below on the device. It opens FairMark's listing in the dApp Store, where you install it like any other app.</p>
          <div class="cta-row">
            <a class="cta-pill lime" href="${DAPP_STORE_DEEP_LINK}">
              <span>Open in dApp Store</span><span class="cta-orb">↗</span>
            </a>
          </div>
          <p style="margin-bottom:0">Nothing happens on a computer—that link only resolves on a device with the dApp Store installed. On the phone you can also search <strong>FairMark</strong> in the store, or paste:<br /><code>${DAPP_STORE_DEEP_LINK}</code></p>
        </div>
      </div>

      <div class="bezel" style="margin:22px 0">
        <div class="bezel-core" style="padding:22px 24px">
          <h2 style="margin-top:0">2. Anywhere else</h2>
          <p>The dApp Store only runs on Seeker and Saga. On another Android device, sideload the same production-signed build.</p>
          <div class="cta-row">
            <a class="cta-pill ghost" href="${APK_RELEASE_URL}">
              <span>Download signed APK</span><span class="cta-orb">↗</span>
            </a>
            <a class="cta-pill ghost" href="https://github.com/fairmarktrade/fairmark">
              <span>Read the source</span><span class="cta-orb">↗</span>
            </a>
          </div>
          <p style="margin-bottom:0"><code>arm64-v8a</code> · Android 12+ · RSA-2048 signed (<code>CN=FairMark, O=Soona</code>) · permissions: <code>INTERNET</code>, <code>VIBRATE</code>, <code>ACCESS_NETWORK_STATE</code></p>
        </div>
      </div>

      <h2>What you need</h2>
      <ul>
        <li>A Seeker or Saga with the dApp Store, or any Android 12+ phone for the APK.</li>
        <li>A Seed Vault or MWA wallet. FairMark never creates, requests, or stores keys.</li>
        <li>Nothing else: no account, no sign-up, no API key.</li>
      </ul>

      <h2>What you get</h2>
      <ul>
        <li><strong>Global Consensus Mark:</strong> OI-weighted trimmed median across 69+ venues, with fake-OI wash venues stripped out.</li>
        <li><strong>Overpay Guardrail:</strong> colliding-ticker and <code>1g</code>/<code>1oz</code> unit mismatches flagged before you sign, with a one-tap switch to the best liquid mint.</li>
        <li><strong>On-chain safety:</strong> GT Score, mint/freeze authority, holder count, and top-10 concentration on every mint.</li>
        <li><strong>Seeker-native execution:</strong> Jupiter V0 swaps signed in Seed Vault, home-screen widget, and Share Sheet <code>$TICKER</code> resolver.</li>
      </ul>

      <h2>Troubleshooting</h2>
      <ul>
        <li><strong>Link does not open:</strong> the dApp Store must be installed and signed in. Search the store instead of tapping.</li>
        <li><strong>APK install blocked:</strong> Android asks you to allow installs from the browser or file manager you downloaded with. That switch is normal for sideloading.</li>
        <li><strong>Data looks stale:</strong> check <a href="/health">/health</a>; if the proxy is healthy, pull down to refresh in the app.</li>
      </ul>
    </main>`;

  return renderShell({
    title: "Install FairMark on Solana Seeker",
    description:
      "FairMark is live on the Solana dApp Store. Install in one tap on Seeker, or sideload the production-signed APK. Data by Coingecko API.",
    activePath: "/install",
    body,
  });
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return "<1m";
}

export function renderStatusHtml(params: {
  coingeckoMode: string;
  session: MarketSessionStatus;
  cache: { entries: number; hits: number; misses: number };
  uptimeSeconds: number;
}): string {
  const modeText = params.coingeckoMode === "analyst_pro" ? "Analyst Pro" : params.coingeckoMode;
  const { hits, misses, entries } = params.cache;
  const sampled = hits + misses;
  const hitRate = sampled > 0 ? Math.round((hits / sampled) * 100) : 0;
  const isGap = params.session.phase === "WEEKEND_GAP" || params.session.phase === "DAILY_PAUSE";
  const row = (label: string, value: string, note = "") => `
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:11px 0;border-bottom:1px solid var(--line)">
          <span style="color:var(--sec);font-size:13px">${escapeHtml(label)}</span>
          <span style="text-align:right"><span style="font-family:'JetBrains Mono',monospace;font-size:13px">${escapeHtml(value)}</span>${note ? `<span style="display:block;color:var(--muted);font-size:11px">${escapeHtml(note)}</span>` : ""}</span>
        </div>`;

  const body = `
    <main class="wrap-narrow legal-wrap">
      <div class="eyebrow">STATUS · FAIRMARK.TRADE</div>
      <h1>Service status</h1>
      <p style="display:flex;align-items:center;gap:9px;font-size:15px;margin:0 0 6px">
        <span class="pulse-dot${isGap ? " amber" : ""}"></span>
        <strong>All systems operational</strong>
      </p>
      <p class="sec-sub">Live from the proxy that serves every screen in the FairMark app. No account, no tracking.</p>

      <div class="bezel" style="margin:22px 0">
        <div class="bezel-core" style="padding:8px 24px 14px">
          ${row("API proxy", "Operational", "fairmark.trade")}
          ${row("Market data", modeText, "Data by Coingecko API")}
          ${row("Market session", params.session.label, `${params.session.etTimeLabel}${params.session.nextTransitionLabel ? ` · ${params.session.nextTransitionLabel}` : ""}`)}
          ${row("Cached responses", String(entries), `${hitRate}% hit rate over ${sampled} requests`)}
          ${row("Uptime", formatUptime(params.uptimeSeconds), "since last deploy")}
        </div>
      </div>

      <p>This page reflects the same probe used by monitoring. Machine-readable equivalent: <a href="/health" style="color:var(--cyan)">/health</a> (JSON).</p>
      <p style="color:var(--muted)">Session detail: ${escapeHtml(params.session.detail)}</p>
      <p style="color:var(--muted)">Consensus marks, mint rankings, and risk labels are computed by FairMark from Coingecko API data.</p>
    </main>`;

  return renderShell({
    title: "Service Status — FairMark",
    description:
      "Live status for the FairMark proxy: API health, CoinGecko data tier, market session, and cache telemetry.",
    activePath: "/status",
    body,
    session: params.session,
  });
}

export function renderPrivacyHtml(): string {
  const body = `
    <main class="wrap-narrow legal-wrap">
      <div class="eyebrow">LEGAL · FAIRMARK.TRADE</div>
      <h1>Privacy Policy</h1>
      <p><strong>Last updated:</strong> December 13, 2026 · <strong>Publisher:</strong> Soona (<code>com.fairmark.seeker</code>)</p>
      <div class="bezel" style="margin:22px 0">
        <div class="bezel-core" style="padding:22px 24px">
          <h2 style="margin-top:0">1. Non-Custodial Architecture</h2>
          <p>The web terminal supports compatible Solana Wallet Standard wallets, the Phantom, Solflare and Backpack browser providers and, where configured, WalletConnect. The Seeker app uses Solana Mobile Wallet Adapter (MWA).</p>
          <p style="margin-bottom:0">FairMark never creates, requests, transmits, or stores private keys, seed phrases, or Seed Vault credentials. Your wallet signs transactions only after you approve them. Connecting a wallet shares its public address without authorizing a swap.</p>
        </div>
      </div>
      <h2>2. Information We Do Not Collect</h2>
      <ul>
        <li>No account, email, phone number or KYC record required to run an order check.</li>
        <li>FairMark does not use wallet activity for advertising.</li>
        <li>No persistent server-side database of user wallet addresses, watchlists, or trade history.</li>
      </ul>
      <h2>3. Local On-Device Storage</h2>
      <p>On the web, watchlists and saved order settings stay in browser storage until cleared. Searches and check inputs reach our API. We hold IP-based rate counters in memory for up to one minute. CoinGecko hosts market icons. Contacting the Desk pilot by email shares the message and sender address with the publisher.</p>
      <p>The browser also stores swap receipts by wallet address, including transaction signatures, quoted amounts and timestamps. Anyone with access to the browser profile may see these records. Disconnecting a wallet does not clear them. Clear site data to remove the local copies. Public transactions remain visible and can appear again in activity lookups.</p>
      <p>Seeker preferences (selected Solana cluster, custom proxy URL, pinned watchlist tickers, local Consensus Proof signatures, and Android Home Widget snapshots) remain on your device and are erased when you clear app storage or uninstall FairMark.</p>
      <h2>4. Network Requests &amp; Third-Party Services</h2>
      <ul>
        <li><strong>FairMark API and CoinGecko.</strong> Loading a connected portfolio sends your public address to FairMark. The public API also accepts wallet addresses directly. We request balances and, when available, profit or loss estimates from CoinGecko. The in-memory cache can contain addresses in lookup keys and public portfolio responses until replacement, eviction or process restart. Cache freshness windows do not set deletion times.</li>
        <li><strong>Wallet providers.</strong> Your wallet receives connection and approval requests. If you choose WalletConnect, its services may process connection metadata such as your IP address and session identifiers under the <a href="https://walletconnect.com/privacy">WalletConnect privacy notice</a>.</li>
        <li><strong>Jupiter and Solana RPC providers.</strong> Jupiter receives swap details such as your public address, mints, amounts and slippage settings to prepare instructions. RPC providers receive addresses and transaction queries for public data such as recent Jupiter swaps involving USDC, <code>.skr</code> domains, SGT ownership and SKR balances. They also receive unsigned transactions for simulation before you decide whether to sign.</li>
        <li><strong>Site resources:</strong> Seeker and information pages request fonts from Google Fonts. Resource providers can receive your IP address and browser request metadata.</li>
        <li><strong>Cloudflare Edge:</strong> Provides HTTPS/TLS termination and DDoS mitigation for <code>fairmark.trade</code>.</li>
        <li><strong>Solana blockchain.</strong> Submitted transactions can permanently expose wallet addresses, amounts, signatures and memos. Each web swap includes a revenue memo identifying the service and product with an opaque reference. Others may link this public activity to you. FairMark cannot erase it.</li>
      </ul>
      <h2>5. Children's Privacy &amp; Contact</h2>
      <p>FairMark is intended for users aged 18+. For privacy questions or requests to access, correct, delete or restrict processing of personal data, email <a style="color:var(--cyan)" href="mailto:code@chainsona.dev">code@chainsona.dev</a>. Do not post personal details publicly. You may complain to your local data protection authority. See the <a style="color:var(--cyan)" href="/terms">Terms of Use</a>.</p>
    </main>`;

  return renderShell({
    title: "Privacy Policy — FairMark",
    description: "Privacy Policy for FairMark (com.fairmark.seeker) by Soona.",
    activePath: "/privacy",
    body,
  });
}

export function renderTermsHtml(): string {
  return renderShell({
    title: "Terms of Use — FairMark",
    description: "FairMark web, API and Seeker terms, market data rights, wallet risks and consumer protections.",
    activePath: "/terms",
    body: renderTermsBody(),
  });
}
