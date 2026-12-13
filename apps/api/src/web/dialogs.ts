import type { Order } from "../lib/order.js";
import { reasonText } from "../lib/order.js";
import { icon } from "./icons.js";
import { escape, short, usd } from "./views.js";
import { request } from "./state.js";

export const method = `<h2 id="modal-title">How the check works</h2>
<p>FairMark estimates the cost of trading the same token quantity across Solana issuers. Token units, custody, transfer rules and redemption rights may differ. Verify the mint and issuer independently.</p>
<h3>Reference and chart</h3>
<p>One perpetual print per venue, at most 15 minutes old. Require $25K open interest or $250K volume in 24h. Filter unusually low open interest, trim 10% of each price tail when possible and weight the median by the square root of open interest. Fewer than two qualifying venues blocks the check.</p>
<p>The chart and 24h stats track the tokenized aggregate. The consensus mark is a separate derivatives reference, not a stock exchange close. Session labels approximate the US weekly schedule and omit holidays.</p>
<h3>Order and depth</h3>
<p>Divide USD size by the mark to get tokens. For each of up to six mints use the first ranked CoinGecko pool with its own spot and reserve. Pin another issuer to include it. Apply a balanced constant-product model, then add a fee on buys or deduct it from sales. The fee input defaults to zero. One basis point (bp) is 0.01%.</p>
<p>Cost = adverse price gap + modeled impact + assumed fee. Positive means worse than the mark. Concentrated liquidity, actual fees and routes can produce different fills. Network fees are excluded.</p>
<p>At 1% of pool value we warn. At 5%, a unit gap above 35%, or cost above your limit we block. Active or unverified authorities and duplicate symbols trigger warnings. ALLOW only means this model found no threshold violation.</p>
<p>Cache windows are 45 seconds for perpetuals, 60 seconds for pools, three minutes for asset summaries and ten minutes for charts and authority checks. No stale fallback for checks. Watch 60s repeats the current order while the tab is visible and flags changes in the decision. It stops on errors.</p>
<a href="/font-licenses.txt" target="_blank" rel="noopener">Font licenses</a>`;

const desk = `<h2 id="modal-title">FairMark Desk</h2>
<p>For teams reviewing Solana orders before signing. Keep using the terminal, saved checks and order API free.</p>
<div class="offer"><strong>$49</strong> / desk per month <span class="count">Proposed pilot</span></div>
<p>We’re testing demand for shared cost limits, team review queues and an approval history. These features are planned. Joining the pilot list starts a conversation and creates no subscription.</p>
<h3>Would it pay for your team?</h3>
<label>Monthly order volume (USD)<input class="boxed" id="volume" type="number" step="any" min="1" value="100000"></label>
<p id="break-even"></p>
<a class="primary" href="mailto:code@chainsona.dev?subject=FairMark%20Desk%20pilot&amp;body=Our%20order%20review%20workflow%20is%3A%20">Discuss pilot by email ${icon("external")}</a>
<p class="hint">Free checks. Approved web swaps include a separate 0.10% USDC platform fee. Please leave out private wallet details.</p>`;

export function dialogs(
  current: () => Order | null,
  saved: () => Order[],
  replay: (order: Order) => void,
  remove: (i: number) => void,
  notice: (s: string) => void,
) {
  const dialog = document.querySelector("dialog")!;
  const body = document.querySelector<HTMLElement>("#modal")!;
  const show = (html: string) => {
    body.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };
  const id = (s: string) => document.getElementById(s)!;
  const showSaved = () => {
    show(
      `<h2 id="modal-title">Saved checks</h2><p>Order settings stay on this device. Replay runs a new market check.</p>` +
        (saved()
          .map(
            (o, i) =>
              `<div class="saved-row"><button data-replay="${i}"><strong>${escape(o.market)} · ${o.side} ${usd(o.sizeUsd)}</strong><small>${o.mint ? short(o.mint) : "Compare issuers"} · ${o.feeBps} bps fee · ${o.limitBps} bps limit</small></button><button data-remove="${i}" aria-label="Remove saved check">${icon("close")}</button></div>`,
          )
          .join("") ||
          '<p class="notice">Use the bookmark beside Check order to save a setup.</p>'),
    );
  };
  function api() {
    const data = current() ?? {
      market: "nvidia",
      side: "buy",
      sizeUsd: 1000,
      limitBps: 100,
      feeBps: 0,
    };
    show(`<h2 id="modal-title">Order API</h2>
      <p>Run a live check, then copy the request for your app. No key required. Up to 30 checks per minute per IP, shared with the terminal.</p>
      <div class="between"><code>POST /api/v1/check</code><a href="/openapi.json" target="_blank" rel="noopener">OpenAPI 3.1 ${icon("external", 14)}</a></div>
      <label>JSON request<textarea id="payload" spellcheck="false" rows="8">${escape(JSON.stringify(data, null, 2))}</textarea></label>
      <p class="terms-notice" id="run-notice">By selecting Run check, you agree to the <a href="/terms" target="_blank" rel="noopener">Terms of Use</a>.</p>
      <div class="action"><button id="run" aria-describedby="run-notice" class="primary">Run check ${icon("arrow")}</button><button id="curl" class="outline">${icon("copy")}Copy cURL</button></div>
      <pre id="response" aria-live="polite">Response appears here</pre>
      <p>Use a CoinGecko RWA ID, buy or sell and $1–$10M at mark. Sells require a case-sensitive Solana mint. Assumed fee 0–1,000 bps. Maximum adverse cost 0–3,500 bps. Positive cost is adverse. Null means unavailable. HTTP 200 includes blocked orders. Follow Retry-After on 429.</p>
      <details><summary>Decision codes</summary>${Object.entries(reasonText)
        .map(([k, v]) => `<p><code>${k}</code> ${escape(v)}</p>`)
        .join("")}</details>
      <p>FairMark estimates only. No raw feed or redistribution rights. Credit CoinGecko on display.</p>`);
    const payload = id("payload") as HTMLTextAreaElement;
    const response = id("response");
    const run = id("run") as HTMLButtonElement;
    payload.oninput = () => {
      response.textContent = "Run to update response";
    };
    run.onclick = async () => {
      const raw = payload.value;
      run.disabled = true;
      response.textContent = "Checking…";
      try {
        const result = await request("/api/v1/check", JSON.parse(raw));
        if (raw === payload.value) response.textContent = JSON.stringify(result, null, 2);
      } catch (e) {
        if (raw === payload.value)
          response.textContent =
            e instanceof SyntaxError ? "Enter valid JSON." : (e as Error).message;
      } finally {
        run.disabled = false;
      }
    };
    id("curl").onclick = async () => {
      try {
        const raw = JSON.stringify(JSON.parse(payload.value)).replaceAll("'", "'\\''");
        await navigator.clipboard.writeText(
          `curl -sS '${location.origin}/api/v1/check' -H 'content-type: application/json' --data '${raw}'`,
        );
        id("curl").textContent = "Copied";
      } catch {
        response.textContent = "Check JSON and clipboard permissions.";
      }
    };
  }
  id("close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    if (location.pathname === "/developers") history.replaceState(null, "", "/" + location.search);
  });
  dialog.onclick = (e) => {
    const button = (e.target as Element).closest("button");
    if (!button) return;
    if (button.dataset.replay !== undefined) {
      dialog.close();
      replay(saved()[+button.dataset.replay]);
    }
    if (button.dataset.remove !== undefined) {
      remove(+button.dataset.remove);
      showSaved();
    }
  };
  id("method").onclick = () => show(method);
  id("saved").onclick = showSaved;
  id("plans").onclick = () => {
    show(desk);
    const v = id("volume") as HTMLInputElement;
    const compute = () => {
      id("break-even").textContent =
        v.validity.valid && v.valueAsNumber >= 1
          ? `Covering $49 would require ${(490000 / v.valueAsNumber).toFixed(2)} bps in monthly cost reductions. This is a break-even calculation. Savings are uncertain.`
          : "Enter a positive monthly volume.";
    };
    v.oninput = compute;
    compute();
  };
  id("developer").onclick = (e) => {
    e.preventDefault();
    api();
  };
  id("api-link").onclick = () => {
    if (!current()) {
      notice("Complete the order before opening it in the API.");
      return;
    }
    api();
  };
  if (location.pathname === "/developers") api();
  document.addEventListener("click", async (e) => {
    const value = (e.target as Element).closest<HTMLElement>("[data-copy]")?.dataset.copy;
    if (value)
      try {
        await navigator.clipboard.writeText(value);
        notice("Mint address copied");
      } catch {
        notice("Clipboard unavailable. Select the address under the mint.");
      }
  });
}
