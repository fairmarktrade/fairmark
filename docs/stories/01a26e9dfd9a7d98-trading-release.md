---
date: 2026-12-13
type: success
status: validated
related_specs:
  - ../specs/01a26e9dfd997049-trading-terminal.md
evidence_links:
  - ../../apps/api/src/lib/order.test.ts
  - ../../apps/api/src/lib/trading-market.test.ts
  - ../../apps/api/src/lib/order-routes.test.ts
---

# Comparing the same quantity across Solana issuers

The legacy mobile check estimates buy-side pressure from a token's reported liquidity. That measure can span multiple pools. In a December 13 NVDA check the service reported about $4.15M total reserve for NVDAX. The first ranked Raydium pool showed about $2.38M minutes later. These observations were taken at different times and illustrate the different measures.

For the trading terminal the price and reserve must come from the same pool. [Pool parsing](../../apps/api/src/lib/trading-pool.ts) verifies the mint's side. The [order model](../../apps/api/src/lib/order.ts) compares a fixed token quantity at each scenario and leaves gaps blank if it cannot support an estimate. A sell stays pinned even when another issuer looks cheaper. Old cached fallback values stay out of the trading client.

## Evidence and limits

On December 13 a local run against live CoinGecko inputs checked $1,000 at the reference mark with a 12 bps assumed fee for Nvidia, Circle and gold. An independent calculation changed token reserves by the requested quantity, solved for cash at constant product and applied the fee. All 14 measurable buy/sell rows matched to the cent. NVDA also had one unavailable pool and a large unit gap. Both were withheld. The [tests](../../apps/api/src/lib/order.test.ts) fix inputs so this check can be repeated without relying on today's quotes.

This establishes arithmetic under the model. Concentrated liquidity, actual routing fees, issue terms and network execution still need separate checks. Before expanding routing, compare estimates with independent executable quotes for each pool type. Keep missing inputs distinct from zero costs.

## Browser verification

The first large-order test showed a misleading summary when every mint failed. An unpriced issuer sorted ahead of a measured depth breach. The [regression test](../../apps/api/src/lib/order.test.ts) now checks that the deepest measured pool with a depth breach supplies the reason ahead of missing data. Pins always take priority.

The [browser smoke test](../../apps/api/scripts/smoke.mjs) exercises the chart range, watchlist, half/base/double sizes, venue view, pinned sell and replay, live JSON API, mobile market search, Desk break-even and provider outage recovery. See the [terminal](../screenshots/01a26e9dfd9a7d98/terminal.png), [large order](../screenshots/01a26e9dfd9a7d98/risk.png), [API](../screenshots/01a26e9dfd9a7d98/api.png) and [mobile](../screenshots/01a26e9dfd9a7d98/mobile.png) captures. The outage is simulated in the browser. Order data in the captures came from the live provider.

## Display boundary

The first API release used browser request metadata to limit access to the terminal's market object. A non-browser client controls its own headers. The web release instead [renders the display on the server](../../apps/api/src/web/presentation.ts). The terminal receives HTML with chart coordinates and formatted tooltip labels. The [route test](../../apps/api/src/lib/order-routes.test.ts) sends the same metadata as a browser and checks that the original series and provider object are absent. Display remains public and can be read by visitors. Request metadata is a browser isolation measure only. The existing native app endpoints are unchanged.

## Footer placement

On December 13, a 1000 × 1500 browser left 325 px of unused space below the terminal footer. A 1920 × 1200 window needed 36 px of extra scrolling because the market list sized itself independently of the rest of the page. At 320 px on the status page the duplicate Install action pushed the header 42 px past the viewport, wider than the footer.

The page now fills at least the visible viewport. The catalog scrolls within its grid row. The terminal and supporting pages keep footers in normal flow after long content, with links that wrap on small screens. At narrow widths the public header keeps the Install link and drops its duplicate button. [Browser geometry checks](../../apps/api/scripts/smoke.mjs) cover desktop, tablet, phone, a long venue list and a provider outage. [Storybook](../../apps/api/src/web/terminal.stories.ts) includes short and long examples.
