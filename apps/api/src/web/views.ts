import { reasonText, type Comparison, type Decision } from "../lib/order.js";
import type { Market, Snapshot } from "./state.js";
import { icon } from "./icons.js";

export const escape = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const usd = (v?: number | null, digits = 2) =>
  v == null
    ? "—"
    : v.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
const compact = (v?: number | null) =>
  v == null
    ? "—"
    : v.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        notation: "compact",
        maximumFractionDigits: 1,
      });
const change = (v?: number | null) =>
  v == null
    ? "—"
    : `<span class="${v <= -0.005 ? "negative" : v >= 0.005 ? "positive" : "quiet"}">${v >= 0.005 ? "+" : ""}${Math.abs(v) < 0.005 ? "0.00" : v.toFixed(2)}%</span>`;
export const short = (mint: string) => escape(mint.slice(0, 5) + "…" + mint.slice(-4));
const status = (decision: Decision) => `<span class="status ${decision}">${decision}</span>`;
const logo = (m: Pick<Market, "image" | "symbol">) =>
  `<span class="avatar"><b>${escape(m.symbol.slice(0, 1))}</b>${m.image?.startsWith("https://coin-images.coingecko.com/") ? `<img alt="" loading="${"type" in m ? "eager" : "lazy"}" src="${escape(m.image)}">` : ""}</span>`;
const star = (id: string, name: string, on: boolean) =>
  `<button class="star" data-favorite="${escape(id)}" aria-label="${on ? "Unwatch" : "Watch"} ${escape(name)}" aria-pressed="${on}">${icon("star", 16)}</button>`;
export const pending = (msg: string) =>
  `<p class="notice"><span class="spinner"></span>${escape(msg)}</p>`;
export const errorView = (msg: string) =>
  `<p class="notice negative">${icon("info")}${escape(msg)}</p>`;

export function marketRows(items: Market[], watch: Market[], current: string) {
  return (
    items
      .map(
        (m) => `<div class="market ${m.id === current ? "active" : ""}">
    ${star(
      m.id,
      m.symbol,
      watch.some((w) => w.id === m.id),
    )}
    <button data-market="${escape(m.id)}" ${m.id === current ? 'aria-current="true"' : ""}>
      ${logo(m)}
      <span class="identity"><b>${escape(m.symbol.toUpperCase())}</b><small>${escape(m.name)}</small></span>
      <span class="price">${usd(m.priceUsd)}<small>${change(m.change24hPct)}</small></span>
    </button></div>`,
      )
      .join("") || '<p class="notice">No markets here. Try another filter or star a market.</p>'
  );
}

export function marketHeader({ book: b }: Snapshot, watched: boolean) {
  return `<div class="instrument">
    ${logo(b)}<div><div class="asset-title"><h1>${escape(b.symbol)}</h1>${star(b.id, b.symbol, watched)}</div>
      <span>${escape(b.name)} · ${escape(b.type.toUpperCase())}</span></div>
    <div class="mark"><strong>${usd(b.mark)}</strong><small>Consensus mark</small></div>
  </div>
  <div class="metrics">
    <div>Tokenized 24h<b>${change(b.change)}</b></div>
    <div>24h volume<b>${compact(b.volume)}</b></div>
    <div>Perp venues<b>${b.venues}</b></div>
    <div>Excluded prints<b>${b.excluded}</b></div>
  </div>`;
}

const reasons = (c: Pick<Comparison, "reasons">) =>
  c.reasons.map((r) => escape(reasonText[r])).join(" ");
const bps = (v: number | null) => (v === null ? "—" : v.toFixed(2) + " bps");
const pair = (label: string, value: string) =>
  `<div class="between"><span>${label}</span><b>${value}</b></div>`;

export function receipt(s: Snapshot) {
  const c = s.selected;
  const time = new Date(s.checkedAt).toISOString().slice(11, 19);
  return `<div class="verdict ${s.decision}" data-decision="${s.decision}">
    <div>${icon("shield", 19)}${status(s.decision)} <strong>${escape(c?.symbol || "Order unavailable")}</strong></div>
    <p>${reasons(s) || "Within your stated limits under this model."}</p>
  </div>
  ${
    c
      ? `<div class="cost">
    ${pair("Price vs. mark", usd(c.gapUsd))}
    ${pair("Pool impact", usd(c.impactUsd))}
    ${pair("Assumed fee", usd(c.feeUsd))}
    ${pair("Estimated cost", usd(c.costUsd))}
    ${pair("Cost / limit (bps)", (c.costBps?.toFixed(2) ?? "—") + " / " + s.order.limitBps)}
  </div>
  ${c.costUsd !== null ? `<p class="hint">${c.costUsd < 0 ? "Negative cost means a modeled advantage at this mark." : "Positive cost means paying more or receiving less than the mark."}</p>` : ""}
  <div class="between address"><a href="https://solscan.io/token/${escape(c.mint)}" target="_blank" rel="noopener">${short(c.mint)} ${icon("external", 13)}</a><button data-copy="${escape(c.mint)}" aria-label="Copy mint address">${icon("copy", 15)}Copy mint</button></div>`
      : ""
  }
  <div class="between freshness"><span>${icon("clock", 14)} Checked ${time} UTC</span><button id="auto" aria-pressed="false">Watch 60s</button></div>`;
}

export function comparisonRows(s: Snapshot) {
  if (!s.comparisons.length)
    return '<p class="notice">No Solana mint listed. Choose another market.</p>';
  const list = s.comparisons
    .map((c) => {
      const item = s.book.listings.find((l) => l.mint === c.mint)!;
      const pool = item.pool;
      const selected = c.mint === s.selected?.mint;
      const why = reasons(c);
      return `<div class="issuer ${selected ? "chosen" : ""}">
    <button class="mint-row" data-pin="${escape(c.mint)}" aria-pressed="${selected}" aria-label="Check ${escape(item.issuer)} ${short(c.mint)}">
      <span><b>${escape(c.symbol)}</b><small>${escape(item.issuer)}</small></span>
      <span>${usd(pool?.priceUsd)}<small>${escape(pool?.dex ?? "—")}</small></span>
      <span>${compact(pool?.liquidityUsd)}</span>
      <span>${usd(c.costUsd)}<small>${bps(c.costBps)}</small></span>
      ${status(c.decision)}${icon("right", 14)}
    </button>
    <details><summary>${short(c.mint)} · ${why || "Within limits"}</summary>
    <div>Mint <a target="_blank" rel="noopener" href="https://solscan.io/token/${escape(c.mint)}">${escape(c.mint)}</a>
    ${pool ? `<br>Pool <a target="_blank" rel="noopener" href="https://www.geckoterminal.com/solana/pools/${encodeURIComponent(pool.address)}">${escape(pool.name)} ${icon("external", 12)}</a>` : ""}
    <br>Holders ${item.security?.holdersCount?.toLocaleString("en-US") ?? "unknown"} · Top ten ${item.security?.top10HolderPct == null ? "unknown" : item.security.top10HolderPct + "%"}</div></details>
    </div>`;
    })
    .join("");
  return `<div class="mint-row labels"><span>Mint / issuer</span><span>Pool price</span><span>TVL</span><span>Est. cost</span><span>Check</span></div>${list}
  <p class="table-note">Select a row to check that mint. Issuer rights and token units can differ. ${s.book.otherMints.length ? "Select another mint in Order check to include it." : ""}</p>`;
}

export function venueRows({ book: b }: Snapshot) {
  return (
    `<div class="venue labels"><span>Venue</span><span>Price</span><span>Open interest</span><span>Basis</span></div>` +
    (b.prints
      .map(
        (
          p,
        ) => `<div data-venue class="venue"><span>${escape(p.market)}<small>${escape(p.symbol)} · ${p.lastTradedAt ? new Date(p.lastTradedAt * 1000).toISOString().slice(11, 19) + " UTC" : "—"}</small></span>
    <span>${usd(p.price)}</span><span>${compact(p.openInterestUsd)}</span><span>${bps(p.recomputedBasisBps)}</span></div>`,
      )
      .join("") || '<p class="notice">No qualifying prints in 15 minutes.</p>') +
    `<p class="table-note">Showing ${b.prints.length} of ${b.venues} qualifying venues by open interest, before trimming. Basis is relative to each venue’s index. ${b.excluded} prints excluded for age, duplicates or liquidity. ${b.flags.map((p) => escape(p.market) + " · " + escape(p.trapReason)).join(" / ")}</p>`
  );
}
export function sizeRows(s: Snapshot) {
  return (
    `<div class="scenario labels"><span>Order</span><span>Mint</span><span>Est. cost</span><span>Check</span></div>` +
    s.ladder
      .map(
        (r) =>
          `<button class="scenario" data-size="${r.sizeUsd}" aria-pressed="${s.order.sizeUsd === r.sizeUsd}"><span>${usd(r.sizeUsd)}</span><span>${escape(r.symbol ?? "—")}</span><span>${usd(r.costUsd)}<small>${bps(r.costBps)}</small></span>${status(r.decision)}</button>`,
      )
      .join("") +
    `<p class="table-note">Select a size to recalculate. ${s.order.mint ? "All sizes use the pinned mint." : "Each size compares eligible mints independently."}</p>`
  );
}
