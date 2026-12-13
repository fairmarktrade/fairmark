import type { LiveQuote } from "../lib/execution.js";
import type { TradeFill } from "../lib/trade-history.js";
import { createWalletHub, WalletSubmissionError } from "./wallet-adapter.js";
import {
  walletChoices,
  portfolioView,
  quoteView,
  quoteCurrent,
  fillView,
  txLink,
  type Portfolio,
} from "./wallet-view.js";
import { local, store, type Display } from "./state.js";
import { escape as e, short } from "./views.js";
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => el<HTMLInputElement>(id);
type History = { rows: TradeFill[]; scanned: number; partial: boolean; nextBefore?: string };
type Receipt = {
  signature: string;
  expected: string;
  symbol: string;
  time: number;
  side: string;
  amount: string;
};
function receipts(address: string): Receipt[] {
  try {
    return (JSON.parse(local("tx." + address)) as Receipt[])
      .slice(0, 30)
      .filter((r) => r && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(r.signature));
  } catch {
    return [];
  }
}
async function request<T>(path: string, data?: unknown): Promise<T> {
  const res = await fetch(path, {
    cache: "no-store",
    signal: AbortSignal.timeout(22000),
    ...(data
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(data),
        }
      : {}),
  });
  const body = await res.json();
  if (!res.ok)
    throw new Error(typeof body.error === "string" ? body.error : "Request failed. Retry shortly.");
  return body;
}
const historyFor = (wallet: string, signature?: string, before?: string) =>
  request<History>("/api/v1/history", { wallet, signature, before });
export function mountWallet(snapshot: () => Display | null, notice: (msg: string) => void) {
  const panel = el<HTMLDialogElement>("wallet-panel"),
    body = el("wallet-body"),
    open = el("wallet-open");
  body.addEventListener(
    "error",
    (event) => {
      const image = event.target;
      if (image instanceof HTMLImageElement && image.matches(".w-icon img")) image.remove();
    },
    true,
  );
  let epoch = 0,
    timer = 0,
    signing = false,
    connecting = 0,
    mode = "";
  let returnToTrade: (() => void) | undefined;
  let choices = "";
  function changed() {
    const address = hub.address();
    open.textContent = address ? "Portfolio · " + short(address) : "Connect wallet";
    if (!panel.open || connecting) return;
    if (mode === "connect" && !address && JSON.stringify(hub.names()) !== choices)
      connect(returnToTrade);
    else if (mode !== "connect" && panel.dataset.account !== (address ?? "")) void account();
  }
  const hub = createWalletHub(document.body.dataset.project ?? "", changed);
  function show(title: string, html: string, view: string) {
    clearInterval(timer);
    mode = view;
    panel.dataset.view = view;
    if (view !== "connect") returnToTrade = undefined;
    epoch++;
    panel.dataset.account = hub.address() ?? "";
    el("wallet-title").textContent = title;
    body.innerHTML = html;
    if (!panel.open) panel.showModal();
    body.scrollTop = 0;
    return epoch;
  }
  function cleanup() {
    if (panel.open || !mode) return;
    mode = "";
    if (connecting) {
      connecting = 0;
      void hub.disconnect().catch(() => notice("Check wallet permissions."));
    }
    returnToTrade = undefined;
    epoch++;
    clearInterval(timer);
    body.replaceChildren();
  }
  function dismiss() {
    panel.close();
    cleanup();
  }
  panel.onclose = cleanup;
  panel.oncancel = (event) => {
    event.preventDefault();
    dismiss();
  };
  const backdrop = (event: MouseEvent) => {
    if (event.target !== panel || mode !== "connect") return false;
    const rect = panel.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX >= rect.right ||
      event.clientY < rect.top ||
      event.clientY >= rect.bottom
    );
  };
  let startedOutside = false;
  panel.onpointerdown = (event) => {
    startedOutside = event.isPrimary && event.button === 0 && backdrop(event);
  };
  panel.onpointercancel = () => {
    startedOutside = false;
  };
  panel.onclick = (event) => {
    if (startedOutside && backdrop(event)) dismiss();
    startedOutside = false;
  };
  el("wallet-close").onclick = dismiss;
  open.onclick = () => account();
  function connect(back?: () => void) {
    const names = hub.names();
    choices = JSON.stringify(names);
    returnToTrade = back;
    const previous = document.activeElement;
    const focused =
      previous instanceof HTMLButtonElement && body.contains(previous)
        ? previous.dataset.connect
        : undefined;
    const id = show(
      "Connect wallet",
      walletChoices(names, hub.icon, panel.dataset.install),
      "connect",
    );
    const detect = el<HTMLButtonElement>("w-detect");
    if (focused || previous?.id === "w-detect") {
      const match = Array.from(body.querySelectorAll<HTMLButtonElement>("[data-connect]")).find(
        (b) => b.dataset.connect === focused,
      );
      (match ?? detect).focus({ preventScroll: true });
    }
    detect.onclick = () => {
      if (connecting) return;
      if (JSON.stringify(hub.names()) !== choices) {
        connect(back);
        return;
      }
      const label = detect.querySelector("span")!;
      label.textContent = "Up to date";
      window.setTimeout(() => {
        label.textContent = "Refresh";
      }, 1800);
    };
    // Some mobile browsers inject providers after page load without a registry event.
    timer = window.setInterval(changed, 1200);
    for (const button of body.querySelectorAll<HTMLButtonElement>("[data-connect]"))
      button.onclick = async () => {
        if (connecting) return;
        connecting = id;
        for (const target of body.querySelectorAll<HTMLButtonElement>("button"))
          target.disabled = true;
        el("w-error").textContent = "";
        button.setAttribute("aria-busy", "true");
        try {
          await hub.connect(button.dataset.connect!);
          if (epoch === id && panel.open) {
            if (back) back();
            else account();
          }
        } catch {
          if (epoch === id && panel.open) {
            button.removeAttribute("aria-busy");
            el("w-error").textContent =
              "Connection cancelled or unavailable. Check " +
              button.dataset.connect +
              " and try again.";
            for (const target of body.querySelectorAll<HTMLButtonElement>("button"))
              target.disabled = false;
            button.focus({ preventScroll: true });
          }
        } finally {
          if (connecting === id) connecting = 0;
        }
      };
  }
  async function account(history = false) {
    const wallet = hub.address();
    if (!wallet) {
      connect();
      return;
    }
    const id = show(
      history ? "Trading history" : "Portfolio",
      `<p class="w-key">Connected · ${e(wallet)}</p>
  <div class="switch"><button id="w-balances" aria-pressed="${!history}">Holdings</button><button id="w-trades" aria-pressed="${history}">Trading history</button></div>
  <div class="between w-tools"><button class="subtle" id="w-refresh">Refresh ↻</button><button id="disconnect" class="subtle">Disconnect</button></div>
  <div id="w-content" aria-live="polite">Loading ${history ? "trades" : "wallet balances"}…</div>`,
      "account",
    );
    el("w-balances").onclick = () => account();
    el("w-trades").onclick = () => account(true);
    el("w-refresh").onclick = () => account(history);
    el("disconnect").onclick = async () => {
      panel.close();
      await hub.disconnect().catch(() => notice("Check wallet permissions."));
      changed();
    };
    const content = el("w-content");
    if (!history) {
      try {
        const p = await request<Portfolio>("/api/wallet/" + encodeURIComponent(wallet) + "/rwas");
        if (id === epoch) content.innerHTML = portfolioView(p);
      } catch {
        content.textContent = "Could not load this address. Check the address and retry.";
      }
      return;
    }
    const saved = receipts(wallet);
    const recent = await historyFor(wallet).catch(() => null);
    if (id !== epoch) return;
    content.innerHTML =
      (recent
        ? `<p>Jupiter USDC swaps · ${recent.scanned} recent signatures scanned. ${recent.partial ? "Partial results. Some transactions were unavailable." : ""}</p>${recent.rows.map(fillView).join("") || "No matching fills in this sample."}`
        : "History unavailable. Check Solscan before retrying.") +
      '<div id="w-older"></div><h3>On this device</h3>' +
      (saved
        .map(
          (r, i) =>
            `<div class="w-row"><div class="between"><b>${e(r.side)} · ${e(r.symbol)}</b>${txLink(r.signature)}</div><small>${new Date(r.time).toLocaleString()}</small><div>Quoted ${e(r.amount)} → ${e(r.expected)}</div><button class="subtle" data-status="${i}">Check fill ↗</button><div id="fill-${i}"></div></div>`,
        )
        .join("") || "<p>No local receipts.</p>");
    if (recent?.nextBefore) {
      let cursor = recent.nextBefore;
      const more = document.createElement("button");
      more.className = "outline";
      more.textContent = "Load older activity";
      el("w-older").append(more);
      more.onclick = async () => {
        more.disabled = true;
        more.textContent = "Loading…";
        const page = await historyFor(wallet, undefined, cursor).catch(() => null);
        if (id !== epoch) return;
        more.disabled = false;
        if (!page) {
          more.textContent = "History unavailable · Retry";
          return;
        }
        more.insertAdjacentHTML(
          "beforebegin",
          "<p>" +
            page.scanned +
            " older signatures scanned. " +
            (page.partial ? "Partial results. " : "") +
            "</p>" +
            (page.rows.map(fillView).join("") || "No matching fills in this sample."),
        );
        if (!page.nextBefore || cursor === page.nextBefore) {
          more.remove();
          return;
        }
        cursor = page.nextBefore;
        more.textContent = "Load older activity";
      };
    }
    for (const button of body.querySelectorAll<HTMLButtonElement>("[data-status]"))
      button.onclick = async () => {
        const n = Number(button.dataset.status);
        button.disabled = true;
        await status(wallet, saved[n], el("fill-" + n), id);
        button.disabled = false;
      };
    if (saved.length) {
      const erase = document.createElement("button");
      erase.textContent = "Clear local receipts";
      erase.className = "outline";
      erase.onclick = () => {
        if (confirm("Clear this wallet’s local receipts? On-chain trades remain public.")) {
          if (store("tx." + wallet, [])) void account(true);
          else notice("Storage unavailable.");
        }
      };
      content.append(erase);
    }
  }
  async function status(wallet: string, r: Receipt, target: HTMLElement, id: number) {
    const history = await historyFor(wallet, r.signature).catch(() => null);
    if (id !== epoch) return false;
    const fill = history?.rows[0];
    target.innerHTML =
      fill && fill.status !== "pending"
        ? fillView(fill)
        : "<p>Confirmation unknown. Check the signature before retrying.</p>";
    if (fill?.output && Number(r.expected) > 0)
      target.innerHTML +=
        "<p>Output vs quote " +
        ((Number(fill.output) / Number(r.expected) - 1) * 100).toFixed(3) +
        "%</p>";
    return !!fill && fill.status !== "pending";
  }
  function trade(
    s: Display,
    old?: { amount: string; mint: string; slippageBps: number; side: "buy" | "sell" },
  ) {
    if (signing) {
      notice("Check your pending wallet request.");
      return;
    }
    const side = old?.side ?? s.order.side,
      buy = side === "buy";
    const mint =
      old?.mint || s.order.mint || s.doc.querySelector("article")?.dataset.selected || "";
    const id = show(
      buy ? "Buy with USDC" : "Sell for USDC",
      `<p class="w-key">Jupiter · Exact input · ${hub.address() ? short(hub.address()!) : "Quote only"}</p>
   <form id="w-order"><div class="switch"><button type="button" id="w-buy" aria-pressed="${buy}">Buy</button><button type="button" id="w-sell" aria-pressed="${!buy}">Sell</button></div>
   <label>Issuer and mint<select id="w-mint" required></select></label><small class="w-key" id="w-address"></small>
   <label>${buy ? "USDC to spend" : "Token units to sell"}<input class="boxed" id="w-amount" inputmode="decimal" autocomplete="off" required maxlength="40" placeholder="0.00" value="${e(old?.amount ?? (buy ? String(s.order.sizeUsd) : ""))}"></label>
   <div class="split"><label>Slippage · bps<input id="w-slip" class="boxed" type="number" min="1" max="200" required value="${old?.slippageBps ?? 50}"></label><label>Max cost · bps<input id="w-limit" class="boxed" type="number" min="0" max="3500" step="any" value="${s.order.limitBps}" required></label></div>
   <p class="hint">Enter unscaled units. Verify issuer conversion and redemption rights. 10 bps USDC fee included. SOL required for network fees and rent. <a href="/terms" target="_blank" rel="noopener">Terms</a></p>
   <button class="outline" id="w-quote">Get live quote</button></form>
   <div id="w-result" aria-live="polite"></div>`,
      "trade",
    );
    const select = el<HTMLSelectElement>("w-mint");
    for (const o of s.doc.querySelectorAll("option")) select.add(new Option(o.text, o.value));
    select.value = mint;
    el("w-address").textContent = select.value;
    function switchSide(next: "buy" | "sell") {
      if (next === side) return;
      if (!input("w-limit").reportValidity() || !input("w-slip").reportValidity()) return;
      trade(
        { ...s, order: { ...s.order, limitBps: +input("w-limit").value } },
        { amount: "", mint: select.value, slippageBps: +input("w-slip").value, side: next },
      );
    }
    el("w-buy").onclick = () => switchSide("buy");
    el("w-sell").onclick = () => switchSide("sell");
    const form = el<HTMLFormElement>("w-order"),
      result = el("w-result"),
      button = el<HTMLButtonElement>("w-quote");
    let attempt = 0;
    const reset = () => {
      attempt++;
      clearInterval(timer);
      button.disabled = false;
      result.replaceChildren();
      el("w-address").textContent = select.value;
    };
    form.oninput = reset;
    select.onchange = reset;
    const payload = () => ({
      market: s.order.market,
      mint: select.value,
      side,
      amount: input("w-amount").value.trim(),
      slippageBps: +input("w-slip").value,
      limitBps: +input("w-limit").value,
      ...(hub.address() ? { wallet: hub.address()! } : {}),
    });
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      if (signing) return;
      reset();
      const seq = attempt;
      const args = payload(),
        wallet = hub.address(),
        intent = JSON.stringify(args),
        started = performance.now();
      const same = () => epoch === id && seq === attempt && panel.open && hub.address() === wallet;
      button.disabled = true;
      result.textContent = wallet
        ? "Checking balances and simulating route…"
        : "Checking Jupiter routes…";
      try {
        const q = await request<LiveQuote>("/api/v1/trade", args);
        if (!same()) return;
        if (Object.entries(args).some(([k, v]) => q.intent[k as keyof typeof args] !== v))
          throw Error("Order changed. Refresh.");
        const deadline = Math.min(Date.now() + 30000 - (performance.now() - started), q.expiresAt);
        const valid = () =>
          same() &&
          !!wallet &&
          quoteCurrent(
            { wallet, intent, deadline },
            hub.address(),
            JSON.stringify(payload()),
            Date.now(),
          ) &&
          performance.now() - started < 30000;
        result.innerHTML = quoteView(q);
        button.textContent = "Refresh quote";
        if (!wallet) {
          const link = document.createElement("button");
          link.className = "primary";
          link.textContent = "Connect to trade";
          link.onclick = () =>
            connect(() => trade({ ...s, order: { ...s.order, limitBps: args.limitBps } }, args));
          result.append(link);
        } else if (!q.blocked && q.prepared) {
          const tx = q.prepared.transaction;
          result.insertAdjacentHTML(
            "beforeend",
            '<label class="w-accept"><input type="checkbox" id="w-agree">I reviewed the mint, warnings, fees and minimum. I am eligible and agree to the Terms of Use.</label><button disabled class="primary" id="w-sign">Review in wallet ↗</button>',
          );
          const sign = el<HTMLButtonElement>("w-sign"),
            accept = input("w-agree");
          accept.onchange = () => {
            sign.disabled = !accept.checked || !valid();
          };
          sign.onclick = async () => {
            if (!valid() || signing || !accept.checked) return;
            signing = true;
            sign.disabled = true;
            accept.disabled = true;
            button.disabled = true;
            for (const field of form.querySelectorAll("input,select,button"))
              field.setAttribute("disabled", "");
            sign.textContent = "Waiting for wallet…";
            try {
              const signature = await hub
                .signAndSend(
                  Uint8Array.from(atob(tx), (c) => c.charCodeAt(0)),
                  valid,
                )
                .catch((err) => {
                  if (err instanceof WalletSubmissionError) return err.signature;
                  throw err;
                });
              const receipt = {
                signature,
                expected: q.expected,
                symbol: q.symbol,
                amount: args.amount,
                side,
                time: Date.now(),
              };
              const stored = store(
                "tx." + wallet,
                [receipt, ...receipts(wallet).filter((r) => r.signature !== signature)].slice(
                  0,
                  30,
                ),
              );
              if (!same()) {
                notice("Check submitted signature in Trading history.");
                return;
              }
              const receiptId = show(
                "Check transaction",
                `<p>Submitted for confirmation. Verify status before retrying.</p>${txLink(signature)}<p>Quoted ${e(args.amount)} → ${e(q.expected)}</p><div id="w-confirm">Checking Solana…</div>${stored ? "" : "<p>Receipt could not be saved locally. Keep the signature link.</p>"}<button class="outline" id="w-history">Trading history</button>`,
                "receipt",
              );
              el("w-history").onclick = () => account(true);
              const target = el("w-confirm");
              void (async () => {
                for (let i = 0; i < 5 && epoch === receiptId; i++) {
                  if (await status(wallet, receipt, target, receiptId)) break;
                  await new Promise((r) => setTimeout(r, 3500));
                }
              })();
            } catch {
              if (same()) {
                clearInterval(timer);
                result.innerHTML =
                  "<p>Wallet request cancelled or interrupted. Check wallet activity before retrying.</p>";
                for (const field of form.querySelectorAll("input,select,button"))
                  field.removeAttribute("disabled");
              }
            } finally {
              signing = false;
            }
          };
        }
        const clock = el("ttl");
        const tick = () => {
          const seconds = Math.ceil(
            Math.min(deadline - Date.now(), 30000 - (performance.now() - started)) / 1000,
          );
          clock.textContent = seconds > 0 ? seconds + "s" : "Expired";
          if (seconds <= 0) {
            clearInterval(timer);
            result.querySelector<HTMLButtonElement>("#w-sign")?.setAttribute("disabled", "");
          }
        };
        timer = window.setInterval(tick, 500);
        tick();
        body.scrollTop = body.scrollHeight;
      } catch (err) {
        if (same()) result.textContent = err instanceof Error ? err.message : "Quote unavailable.";
      } finally {
        if (same() && !signing) button.disabled = false;
      }
    };
  }
  el("trade-open").onclick = () => {
    const s = snapshot();
    if (s) trade(s);
  };
}
