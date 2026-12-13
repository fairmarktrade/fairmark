import type { Order } from "../lib/order.js";
import { catalog } from "./catalog.js";
import { bindChart } from "./chart.js";
import { dialogs } from "./dialogs.js";
import { ticket, transition, readSaved, local, display, store, type Display } from "./state.js";
import { pending, errorView, short } from "./views.js";
import "./chart.css";
import "./terminal.css";
import "./wallet.css";
import { mountWallet } from "./wallet.js";

const id = <T extends HTMLElement = HTMLElement>(name: string) =>
  document.getElementById(name) as T;
const input = (name: string) => id<HTMLInputElement>(name);
const mint = id<HTMLSelectElement>("mint");
const sell = document.querySelector<HTMLButtonElement>("[data-side=sell]")!;
const save = id<HTMLButtonElement>("save");
const order = id<HTMLFormElement>("order");
const result = id("result"),
  rows = id("rows"),
  plot = id("plot");
const slug = new URLSearchParams(location.search).get("market") ?? "";
let market = /^[a-z0-9][a-z0-9-]{0,119}$/.test(slug) ? slug : "nvidia";
let side: Order["side"] = "buy",
  days = 7,
  tab = "issuers";
let snapshot: Display | null = null,
  latest: Display | null = null;
let controller: AbortController | undefined;
let auto = false,
  toastTimer = 0,
  timer = 0,
  received = 0;
let saved = readSaved(local("saved"));

function notice(message: string) {
  id("toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (id("toast").textContent = ""), 3000);
}
function options(value = "") {
  mint.replaceChildren(new Option(side === "buy" ? "Compare issuers" : "Select mint to sell", ""));
  mint.required = side === "sell";
  latest?.doc
    .querySelectorAll("option")
    .forEach((option) => mint.add(new Option(option.text, option.value)));
  if (value && ![...mint.options].some((o) => o.value === value))
    mint.add(new Option(short(value), value));
  mint.value = value;
}
function current() {
  return ticket({
    market,
    side,
    mint: mint.value,
    sizeUsd: input("sizeUsd").value,
    feeBps: input("feeBps").value,
    limitBps: input("limitBps").value,
  });
}
function chart() {
  if (!latest) return;
  plot.innerHTML = latest.fragment("days-" + days);
  bindChart(plot);
}
function table() {
  if (!snapshot) return;
  rows.innerHTML = snapshot.fragment(tab);
}
function highlight() {
  for (const [name, value] of [
    ["tab", tab],
    ["days", String(days)],
    ["side", side],
    ["size", input("sizeUsd").value],
  ]) {
    document
      .querySelectorAll<HTMLElement>("[data-" + name + "]")
      .forEach((button) =>
        button.setAttribute("aria-pressed", String(button.dataset[name] === value)),
      );
  }
}
function invalidate(message: string) {
  clearTimeout(timer);
  controller?.abort();
  snapshot = null;
  save.disabled = true;
  id<HTMLButtonElement>("trade-open").disabled = true;
  id("units").textContent = "";
  result.innerHTML = rows.innerHTML = message;
  highlight();
}
function schedule() {
  clearTimeout(timer);
  if (!snapshot) return;
  const age = Date.now() - received;
  timer = window.setTimeout(
    () => {
      if (auto && !document.hidden) void check();
      else invalidate('<p class="notice">Check expired. Refresh for current estimates.</p>');
    },
    Math.max(1000, (auto ? 60000 : 120000) - Math.max(0, age)),
  );
}

async function check() {
  const data = current();
  if (!data) {
    invalidate(
      errorView(
        !mint.value && side === "sell"
          ? "Select the mint you hold."
          : "Complete the order fields within the allowed range.",
      ),
    );
    return;
  }
  invalidate(pending("Checking Solana pools…"));
  const signal = (controller = new AbortController()).signal;
  const timeout = window.setTimeout(
    () => controller?.signal === signal && controller.abort("timeout"),
    24000,
  );
  try {
    const response = await display(data, signal);
    if (signal.aborted) return;
    const alert = auto ? transition(latest, response) : "";
    if (alert) notice(alert);
    latest = snapshot = response;
    received = Date.now();
    sell.disabled = false;
    options(data.mint);
    id("instrument").innerHTML = response.fragment("instrument");
    const star = id("instrument").querySelector("button")!;
    if (markets.watched(market)) {
      star.setAttribute("aria-pressed", "true");
      star.setAttribute("aria-label", "Unwatch " + response.book.symbol);
    }
    for (const key of ["mintCount", "venueCount", "session", "units"])
      id(key).textContent = response.doc.getElementById(key)!.textContent;
    id("session").title = "Indicative US schedule, excludes holidays";
    markets.register(response.book);
    chart();
    table();
    result.innerHTML = response.fragment("receipt");
    id("auto").title = "Refresh every 60s while visible and flag decision changes";
    id("auto").setAttribute("aria-pressed", String(auto));
    save.disabled = false;
    id<HTMLButtonElement>("trade-open").disabled = mint.options.length < 2;
    schedule();
    highlight();
  } catch (e) {
    if (signal.aborted && signal.reason !== "timeout") return;
    const message = errorView(signal.aborted ? "Check timed out. Retry." : (e as Error).message);
    invalidate(message);
    id("instrument").innerHTML = message;
    auto = false;
    plot.replaceChildren();
    latest = null;
    id("mintCount").textContent = id("venueCount").textContent = id("session").textContent = "";
  } finally {
    clearTimeout(timeout);
  }
}

function choose(idValue: string, replay?: Order) {
  sell.disabled = true;
  market = idValue;
  latest = null;
  side = replay?.side ?? "buy";
  tab = "issuers";
  if (replay)
    for (const k of ["sizeUsd", "feeBps", "limitBps"] as const) input(k).value = String(replay[k]);
  options(replay?.mint);
  id("instrument").innerHTML = pending("Loading market…");
  plot.replaceChildren();
  id("mintCount").textContent = id("venueCount").textContent = "";
  history.replaceState(null, "", "/?market=" + encodeURIComponent(market));
  markets.render();
  void check();
}
mountWallet(() => snapshot, notice);
const markets = catalog(choose, () => market, notice);
id("count").textContent = String(saved.length);
function persist() {
  id("count").textContent = String(saved.length);
  if (!store("saved", saved)) notice("Storage unavailable. Saved for this session only.");
}
save.onclick = () => {
  if (!snapshot) return;
  const settings = snapshot.order;
  saved = [
    settings,
    ...saved.filter((row) => JSON.stringify(row) !== JSON.stringify(settings)),
  ].slice(0, 20);
  notice("Order settings saved");
  persist();
};
dialogs(
  current,
  () => saved,
  (o) => choose(o.market, o),
  (i) => {
    saved.splice(i, 1);
    persist();
  },
  notice,
);
order.onsubmit = (e) => {
  e.preventDefault();
  void check();
};
order.oninput = (e) => {
  if (e.target !== mint) invalidate('<p class="notice">Run the check to update this order.</p>');
};
mint.onchange = () => void check();
document.addEventListener("click", (event) => {
  const button = (event.target as Element).closest("button");
  if (!button) return;
  const d = button.dataset;
  if (d.days) {
    days = Number(d.days);
    highlight();
    chart();
  }
  if (d.tab) {
    tab = d.tab;
    highlight();
    table();
  }
  if (d.side === "buy" || d.side === "sell") {
    side = d.side;
    options(mint.value);
    void check();
  }
  if (d.size) {
    input("sizeUsd").value = d.size;
    void check();
  }
  if (d.pin) {
    mint.value = d.pin;
    void check();
  }
  if (button.id === "auto") {
    auto = !auto;
    button.setAttribute("aria-pressed", String(auto));
    schedule();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (auto && latest && Date.now() - received >= 60000) void check();
  else if (snapshot && Date.now() - received >= 120000)
    invalidate('<p class="notice">Check expired. Refresh for current estimates.</p>');
});
document.addEventListener(
  "error",
  (event) => {
    if (event.target instanceof HTMLImageElement) event.target.remove();
  },
  true,
);
void check();
