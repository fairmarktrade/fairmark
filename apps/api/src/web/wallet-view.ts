import { walletInstall } from "./wallet-install.js";
import { icon } from "./icons.js";
import type { WalletBalanceEnriched } from "../lib/wallet-balances.js";
import type { LiveQuote } from "../lib/execution.js";
import type { TradeFill } from "../lib/trade-history.js";
import { escape as e, short, usd } from "./views.js";
export interface Portfolio {
  available: boolean;
  balances: WalletBalanceEnriched[];
  totalValueUsd: number;
  totalRealizedPnlUsd: number | null;
  totalUnrealizedPnlUsd: number | null;
  hiddenTokenCount: number;
  note?: string;
}
export function quoteCurrent(
  q: { wallet: string; intent: string; deadline: number },
  wallet: string | null,
  intent: string,
  now: number,
) {
  return q.wallet === wallet && intent === q.intent && now < q.deadline;
}
export function portfolioView(p: Portfolio) {
  if (!p.available)
    return '<p class="notice">Portfolio unavailable. Holdings and P&amp;L could not be verified.</p>';
  const holdings = p.balances.slice().sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
  return `<div class="w-total"><small>Visible holdings · USD</small><strong>${usd(p.totalValueUsd)}</strong>
 <div class="between"><span>Unrealized P&amp;L<br><b>${usd(p.totalUnrealizedPnlUsd)}</b></span><span>Realized P&amp;L<br><b>${usd(p.totalRealizedPnlUsd)}</b></span></div></div>
 <p class="hint">CoinGecko · ${holdings.length} shown · ${p.hiddenTokenCount} hidden. Balances may lag 60s, P&amp;L 3 min. Coverage can differ. A dash means unavailable.${p.note ? " Partial coverage." : ""}</p>
 ${holdings.map((b) => `<section class="w-row"><div class="between"><b>${e(b.symbol)}</b><b>${usd(b.valueUsd)}</b></div><div class="between"><span>${b.balance.toLocaleString("en-US", { maximumSignificantDigits: 9 })} units</span><span>${b.valueUsd != null && p.totalValueUsd > 0 ? ((100 * b.valueUsd) / p.totalValueUsd).toFixed(1) + "%" : "—"}</span></div><div class="between"><span>${short(b.tokenAddress)}</span><span>Open P&amp;L ${usd(b.unrealizedPnlUsd)}</span></div><details><summary>Token details</summary>${e(b.name)}<br>${e(b.tokenAddress)}<br>Realized ${usd(b.realizedPnlUsd)}</details></section>`).join("") || "<p>No priced holdings found.</p>"}`;
}
export const txLink = (s: string) =>
  `<a target="_blank" rel="noopener" href="https://solscan.io/tx/${encodeURIComponent(s)}">${short(s)} ↗</a>`;
const token = (s: string) =>
  s === "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" ? "USDC" : short(s);
export function fillView(f: TradeFill) {
  return `<div class="w-row"><div class="between"><b>${f.fairmark ? "FairMark" : "Jupiter"} · ${e(f.status)}</b>${txLink(f.signature)}</div>
 ${f.inputMint && f.outputMint ? `<div>${e(f.input)} ${token(f.inputMint)} → ${e(f.output)} ${token(f.outputMint)}</div>` : ""}
 <small>${f.time ? new Date(f.time * 1000).toLocaleString() : "Awaiting confirmation"} · Network ${e(f.feeSol)} SOL</small></div>`;
}
export function quoteView(q: LiveQuote) {
  const buy = q.intent.side === "buy",
    unit = buy ? e(q.symbol) : "USDC";
  const p = q.prepared;
  return `<div class="w-total"><div class="between"><small>${buy ? "Buy" : "Sell"} · ${e(q.issuer)}</small><b id="ttl"></b></div>
 <strong>${e(q.expected)} ${unit}</strong>
 <div class="between"><span>Minimum received</span><b>${e(q.minimum)} ${unit}</b></div>
 <div class="between"><span>Exact spend</span><b>${e(q.intent.amount)} ${buy ? "USDC" : e(q.symbol)}</b></div></div>
 <section class="w-row"><div class="between"><span>FairMark · 0.10% included</span><b>${e(q.feeUsdc)} USDC</b></div>
 <div class="between"><span>Cost at minimum vs mark</span><b>${q.guard ? q.guard.worstBps.toFixed(2) + " bps" : "—"}</b></div>
 ${p ? `<div class="between"><span>Network + priority</span><b>${p.networkFee / 1e9} SOL</b></div><div class="between"><span>Additional account rent</span><b>${(p.solDebit - p.networkFee) / 1e9} SOL</b></div>` : ""}
 <div>Jupiter · ${e(q.route.join(" / "))}</div><details><summary>Token accounts &amp; fees</summary>Input mint<br>${e(q.inputMint)}<br>Output mint<br>${e(q.outputMint)}<br>Treasury USDC<br>${e(q.feeAccount)}<br>Fee amount estimated. Sale proceeds and fees may change at execution.</details></section>
 ${q.warnings.length ? `<div class="w-risk"><b>${q.blocked ? "Swap blocked" : "Review warnings"}</b>${q.warnings.map((x) => "<div>" + e(x) + "</div>").join("")}</div>` : ""}`;
}

type IconLookup = (name: string) => string | undefined;
function walletIcon(name: string, lookup?: IconLookup) {
  const local = name === "WalletConnect" || walletInstall(name)?.[0] === name;
  const icon = local ? undefined : lookup?.(name);
  // Treat untrusted extension icons as images only. Never fetch a remote icon.
  const source = local
    ? "/assets/wallet-" + name.toLowerCase() + ".svg"
    : typeof icon === "string" &&
        icon.length <= 131072 &&
        /^data:image\/(?:png|webp|gif|svg\+xml);base64,[A-Za-z0-9+/]+={0,2}$/.test(icon)
      ? icon
      : undefined;
  return `<i class="w-icon" aria-hidden="true">${source ? `<img src="${e(source)}" alt="" width="24" height="24">` : ""}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8"/><path d="M21 12h-5a2 2 0 0 0 0 4h5z"/></svg></i>`;
}
export function walletChoices(names: string[], lookup?: IconLookup, install?: string) {
  const selected = walletInstall(install);
  const offer =
    selected && !names.some((name) => name.toLowerCase() === selected[0].toLowerCase())
      ? selected
      : undefined;
  const available = names
    .map(
      (name) => `
    <button type="button" class="w-choice" data-connect="${e(name)}" aria-label="Connect ${e(name)}">
      ${walletIcon(name, lookup)}<b>${e(name)}</b>
      ${icon("right", 20)}<span class="w-wait"><i class="spinner"></i>Waiting…</span>
    </button>`,
    )
    .join("");
  const download = offer
    ? `<div class="w-install"><a href="${offer[1]}" target="_blank" rel="noopener noreferrer">${walletIcon(offer[0])}Get ${offer[0]}${icon("external", 15)}</a></div>`
    : "";
  return `<p class="w-intro">${names.length ? "View your portfolio and recent swaps." : "No wallet detected. Enable an extension or open FairMark in your wallet browser."}</p>
    ${names.length ? `<div class="w-list">${available}</div>` : ""}
    <div id="w-error" role="status"></div>
    ${download}
    <div class="w-safety">${icon("shield", 17)}
      <div>Each trade needs your approval.<br>Never share your recovery phrase.</div>
    </div>
    <div class="w-actions">
      <a href="/privacy" target="_blank" rel="noopener">Wallet privacy${icon("external", 14)}</a>
      <button id="w-detect" type="button" aria-label="Refresh wallet list">${icon("refresh", 14)}<span aria-live="polite">Refresh</span></button>
    </div>`;
}
