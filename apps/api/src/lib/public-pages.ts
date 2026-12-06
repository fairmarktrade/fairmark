import type { MarketSessionStatus } from "./session.js";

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
  body: string;
  activePath: "/" | "/privacy" | "/terms";
}): string {
  const navLink = (href: string, label: string, active: boolean) =>
    `<a href="${href}" class="nav-link${active ? " active" : ""}">${label}</a>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}" />
  <meta name="theme-color" content="#000000" />
  <style>
    :root { --bg:#000; --card:#0d0e11; --line:#23262d; --ink:#f5f7fa; --muted:#9aa1ae; --lime:#c8f135; --cyan:#45d9ff; }
    * { box-sizing:border-box; }
    body { margin:0; background:var(--bg); color:var(--ink); font:15px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; }
    .wrap { max-width:780px; margin:0 auto; padding:28px 20px 64px; }
    header { display:flex; align-items:center; justify-content:space-between; gap:16px; padding-bottom:20px; border-bottom:1px solid var(--line); flex-wrap:wrap; }
    .brand { display:flex; align-items:center; gap:10px; font-weight:800; letter-spacing:.08em; font-size:16px; text-decoration:none; color:var(--ink); }
    .dot { width:8px; height:8px; border-radius:99px; background:var(--lime); display:inline-block; }
    nav { display:flex; gap:16px; font-size:13px; }
    .nav-link { color:var(--muted); text-decoration:none; }
    .nav-link.active, .nav-link:hover { color:var(--ink); }
    h1 { font-size:32px; line-height:1.15; letter-spacing:-.02em; margin:28px 0 10px; }
    h2 { font-size:17px; margin:26px 0 8px; color:var(--ink); }
    p, li { color:var(--muted); }
    strong { color:var(--ink); }
    code { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; color:var(--lime); background:#14161b; padding:2px 6px; border-radius:6px; }
    .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px 20px; margin:18px 0; }
    .pill { display:inline-flex; align-items:center; gap:8px; font:600 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace; color:var(--lime); background:#141a0c; border:1px solid #2b3a12; padding:6px 10px; border-radius:999px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:12px; margin-top:14px; }
    .btn { display:inline-block; background:var(--lime); color:#000; font-weight:700; text-decoration:none; padding:10px 16px; border-radius:999px; font-size:14px; margin-right:10px; margin-top:8px; }
    .btn-ghost { background:transparent; color:var(--ink); border:1px solid var(--line); }
    footer { margin-top:44px; padding-top:18px; border-top:1px solid var(--line); font-size:12px; color:var(--muted); display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    footer a { color:var(--muted); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <a class="brand" href="/"><span class="dot"></span>FAIRMARK</a>
      <nav>
        ${navLink("/", "Overview", opts.activePath === "/")}
        ${navLink("/health", "API Health", false)}
        ${navLink("/privacy", "Privacy", opts.activePath === "/privacy")}
        ${navLink("/terms", "Terms", opts.activePath === "/terms")}
      </nav>
    </header>
    ${opts.body}
    <footer>
      <span>Data by Coingecko API · Consensus marks, mint rankings, and risk labels are computed by FairMark.</span>
      <span><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="https://github.com/MaikersHQ/fairmark">GitHub</a></span>
    </footer>
  </div>
</body>
</html>`;
}

export function renderLandingHtml(params: {
  coingeckoMode: string;
  session: MarketSessionStatus;
}): string {
  const modeLabel = escapeHtml(params.coingeckoMode);
  const sessionLabel = escapeHtml(`${params.session.label} · ${params.session.etTimeLabel}`);
  const body = `
    <p style="margin-top:24px"><span class="pill"><span class="dot"></span>LIVE · ${sessionLabel}</span></p>
    <h1>See the real price on Solana Seeker.</h1>
    <p>FairMark is a native Solana Seeker pre-trade execution terminal for tokenized stocks, ETFs, and commodities. It reconciles 70+ global venues into an OI-weighted Global Consensus Mark, filters fake-OI traps, ranks competing Solana SPL mints by net edge, and executes non-custodial Jupiter swaps via Seeker Seed Vault.</p>
    <p>
      <a class="btn" href="https://github.com/MaikersHQ/fairmark">View on GitHub</a>
      <a class="btn btn-ghost" href="/health">Inspect Live /health JSON</a>
    </p>
    <div class="grid">
      <div class="card">
        <h2 style="margin-top:0">Live Proxy Status</h2>
        <p style="margin:0">Service: <code>fairmark-api</code><br />CoinGecko Mode: <code>${modeLabel}</code><br />Session: <strong>${escapeHtml(params.session.label)}</strong></p>
      </div>
      <div class="card">
        <h2 style="margin-top:0">Public Endpoints</h2>
        <p style="margin:0"><code>GET /health</code><br /><code>GET /api/markets</code><br /><code>GET /api/rwa/:id</code><br /><code>GET /api/widget/summary</code></p>
      </div>
      <div class="card">
        <h2 style="margin-top:0">Built for Seeker</h2>
        <p style="margin:0">Seed Vault MWA swaps, on-chain Memo Consensus Proofs, Android Home Widget, Share Sheet resolver, SGT + liquid &amp; staked <code>SKR</code> Pass.</p>
      </div>
    </div>`;

  return renderShell({
    title: "FairMark — Pre-Trade Execution Intelligence for Solana Seeker",
    description:
      "Compare competing Solana tokenized stock mints against 70+ global venues and swap in 1 tap via Seeker Seed Vault. Data by Coingecko API.",
    body,
    activePath: "/",
  });
}

export function renderPrivacyHtml(): string {
  const body = `
    <h1>Privacy Policy</h1>
    <p><strong>Last updated:</strong> December 6, 2026 · <strong>Publisher:</strong> MaikersHQ (<code>com.fairmark.seeker</code>)</p>
    <div class="card">
      <h2 style="margin-top:0">1. Non-Custodial Architecture</h2>
      <p style="margin-bottom:0">FairMark never creates, requests, transmits, or stores private keys, seed phrases, or Seed Vault credentials. All transaction signing occurs exclusively inside your Seeker Seed Vault or Mobile Wallet Adapter (MWA) wallet app after explicit approval.</p>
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
    <p>FairMark is intended for users aged 18+. For privacy questions, open an issue at <a style="color:var(--cyan)" href="https://github.com/MaikersHQ/fairmark">github.com/MaikersHQ/fairmark</a> or use the support contact listed on our Solana dApp Store listing.</p>`;

  return renderShell({
    title: "Privacy Policy — FairMark",
    description: "Privacy Policy for FairMark (com.fairmark.seeker) by MaikersHQ.",
    body,
    activePath: "/privacy",
  });
}

export function renderTermsHtml(): string {
  const body = `
    <h1>Terms of Use</h1>
    <p><strong>Last updated:</strong> December 6, 2026 · <strong>Publisher:</strong> MaikersHQ (<code>com.fairmark.seeker</code>)</p>
    <div class="card">
      <h2 style="margin-top:0">1. Informational Tool — Not Financial Advice</h2>
      <p style="margin-bottom:0">FairMark provides real-time tokenized RWA market reconciliation and pre-trade spread analysis. Nothing in FairMark constitutes financial, investment, legal, or tax advice or an offer to buy or sell any asset.</p>
    </div>
    <h2>2. Data Attribution &amp; Computed Metrics</h2>
    <p>Underlying market prices, derivatives open interest, on-chain liquidity, token security attributes, and wallet balances are sourced from <strong>CoinGecko API</strong> (<code>Data by Coingecko API</code>) and public Solana RPC nodes. Global Consensus Marks, Solana Mint Rankings, Basis Recomputations, Fake-OI Trap Exclusions, Savings Estimates, and Risk Labels are computed by FairMark and may be delayed or incomplete during network disruptions.</p>
    <h2>3. Non-Custodial Execution &amp; Irreversibility</h2>
    <p>FairMark does not custody assets or act as a broker or exchange. Swaps are routed through third-party aggregators (such as Jupiter) and executed directly on Solana only after you explicitly sign them in your wallet. Blockchain transactions are irreversible; verify mint addresses, slippage, and liquidity before signing.</p>
    <h2>4. Jurisdictional Responsibility &amp; Warranty Disclaimer</h2>
    <p>You are responsible for ensuring compliance with local laws regarding tokenized securities and digital assets. FairMark is proprietary source-available software (All Rights Reserved) provided <strong>AS IS</strong> without warranty of any kind.</p>`;

  return renderShell({
    title: "Terms of Use — FairMark",
    description: "Terms of Use and Risk Disclaimer for FairMark (com.fairmark.seeker) by MaikersHQ.",
    body,
    activePath: "/terms",
  });
}
