import { walletInstall } from "./wallet-install.js";
import { icon, logo, solana } from "./icons.js";

const credits =
  '<span class="credits"><a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener">Data by Coingecko API</a> · <a href="https://www.geckoterminal.com/solana" target="_blank" rel="noopener">GeckoTerminal</a></span>';

export function renderTerminal(path: "/" | "/developers" = "/", version = "", install?: string) {
  const selected = walletInstall(install);
  const revision = version ? "?v=" + encodeURIComponent(version) : "";
  const title =
    path === "/" ? "FairMark — Solana trading terminal" : "FairMark — Order API playground";
  const description =
    path === "/"
      ? "Compare Solana issuers of tokenized stocks, ETFs and commodities. Check order costs, pool liquidity and risk before trading."
      : "Simulate a Solana order with FairMark. Inspect costs, warnings and size limits in JSON and copy the cURL request.";
  const image = "https://fairmark.trade/assets/terminal-v1.png";
  const alt =
    "FairMark web terminal and order API. Check the cost before you trade tokenized assets on Solana.";
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://fairmark.trade${path}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@fairmark_trade">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">
<meta name="theme-color" content="#090a0d">
<link rel="icon" href="/assets/favicon.png">
<link rel="stylesheet" href="/terminal.css${revision}">
<script type="module" src="/terminal.js${revision}"></script>
</head><body class="terminal-shell">
<header><div class="top">
<a class="brand" href="/">${logo}FairMark</a>
<nav>
<a href="/" class="current">${icon("chart")}Terminal</a>
<button id="saved">${icon("save")}Saved<span class="count" id="count">0</span></button>
<a href="/developers" id="developer">${icon("code")}API</a>
<button id="plans">Desk pilot</button>
</nav>
<div class="session" id="session"></div>
<button class="outline" id="wallet-open">Connect wallet</button>
<a class="seeker" href="/install">${icon("phone")} Seeker app ${icon("external", 14)}</a>
</div></header>
<main>
<button id="browse">${icon("search")} Search markets <span>${icon("right")}</span></button>
<aside id="catalog" class="pane" aria-label="Markets">
<div class="between"><h2>Markets</h2>
<button class="subtle" id="watch" aria-pressed="false">${icon("star", 15)}Watchlist</button>
<button id="dismiss" aria-label="Close markets">${icon("close")}</button></div>
<label class="search">${icon("search")}<input type="search" id="search" aria-label="Search markets" placeholder="Search name or ticker" maxlength="60" autocomplete="off"><kbd>/</kbd></label>
<div id="filters" class="switch" aria-label="Asset type">
${[
  ["all", "All"],
  ["stock", "Stocks"],
  ["etf", "ETFs"],
  ["commodity", "Commodities"],
]
  .map(
    ([key, title]) =>
      `<button data-filter="${key}" aria-pressed="${key === "all"}">${title}</button>`,
  )
  .join("")}</div>
<div class="between captions"><span>Asset</span><span>Price / 24h</span></div>
<div id="markets">Loading markets…</div>
<div class="catalog-foot" id="catalog-status"></div>
</aside>
<section class="center">
<section class="pane quote">
<div id="instrument"><h1>Loading market…</h1></div>
<div class="between chart-head"><span><i></i>Tokenized price <span class="quiet">· USD</span></span>
<div class="switch small">${[1, 3, 7].map((d) => `<button data-days="${d}" aria-pressed="${d === 7}">${d}D</button>`).join("")}</div></div>
<div id="plot"></div>
<div class="between chart-foot">${credits}<button class="subtle" id="method">${icon("info", 14)}Method</button></div>
</section>
<section class="pane compare">
<div class="tabs">
<button data-tab="issuers" aria-pressed="true">Solana mints <span id="mintCount" class="count"></span></button>
<button data-tab="venues" aria-pressed="false">Perp venues <span id="venueCount" class="count"></span></button>
<button data-tab="sizes" aria-pressed="false">Size test</button>
</div>
<div id="rows"></div>
</section>
</section>
<section class="pane ticket">
<div class="between"><h2>Order check</h2><span class="network">${solana} Solana</span></div>
<form id="order">
<div class="switch side">
<button type="button" data-side="buy" aria-pressed="true">Buy</button>
<button type="button" data-side="sell" disabled aria-pressed="false">Sell</button>
</div>
<label for="sizeUsd" class="between">Order value at mark <span id="units"></span></label>
<div class="size"><span>$</span><input id="sizeUsd" type="number" inputmode="decimal" min="1" max="10000000" step="any" value="1000" required aria-label="Order value at mark"><span>USD</span></div>
<div class="presets">${[100, 1000, 5000, 10000].map((n) => `<button type="button" data-size="${n}" aria-pressed="${n === 1000}">$${n.toLocaleString("en-US")}</button>`).join("")}</div>
<label for="mint">Solana mint</label><select id="mint"><option value="">Compare issuers</option></select>
<div class="split">
<label>Assumed fee <span class="field"><input id="feeBps" type="number" min="0" max="1000" step="any" inputmode="decimal" required value="0">bps</span></label>
<label>Max cost <span class="field"><input id="limitBps" type="number" min="0" max="3500" step="any" inputmode="decimal" required value="100">bps</span></label>
</div>
<p class="terms-notice" id="check-notice">By selecting Check order, you agree to the <a href="/terms" target="_blank" rel="noopener">Terms of Use</a>.</p>
<div class="action">
<button type="submit" class="primary" id="check" aria-describedby="check-notice">${icon("refresh")}Check order</button>
<button type="button" class="outline" aria-label="Save order settings" title="Save order settings" id="save" disabled>${icon("save", 19)}</button>
</div>
</form>
<button class="outline" id="trade-open" disabled>Get Jupiter quote <span>↗</span></button>
<div id="result" aria-live="polite"></div>
<div class="ticket-foot"><button id="api-link" class="subtle">${icon("code")}Try this order in API</button>
<p>Checks are simulations. Web swaps use exact input and include a 0.10% USDC fee. Network costs extra.</p></div>
</section>
</main>
<footer><span>FairMark estimates · No investment advice</span><span><a href="/seeker">Seeker</a><a href="/status">Status</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="https://github.com/fairmarktrade/fairmark">GitHub ${icon("external", 13)}</a></span></footer>
<dialog aria-labelledby="modal-title"><button id="close" aria-label="Close">${icon("close", 20)}</button><div id="modal"></div><div class="dialog-foot">${credits}</div></dialog>
<dialog class="wallet" id="wallet-panel"${selected ? ` data-install="${selected[0]}"` : ""} aria-labelledby="wallet-title"><div class="w-head"><button id="wallet-close" aria-label="Close wallet panel">${icon("close", 20)}</button><h2 id="wallet-title"></h2></div><div id="wallet-body"></div></dialog>
<div id="toast" role="status"></div>
<noscript>Enable JavaScript to compare markets or use the <a href="/openapi.json">order API</a>.</noscript>
</body></html>`;
}
