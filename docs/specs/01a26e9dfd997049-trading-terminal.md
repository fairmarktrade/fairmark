---
date: 2026-12-13
type: feature
status: in progress
---

# Solana trading terminal and order checks

A trader comparing issuers needs the same quantity, side and fee assumptions on every row. A desk selling an existing position must keep its exact Solana mint. The browser and versioned API use the same order check. Existing Seeker clients keep their routes and signing flow.

## Order check

![Market checks and failure paths](./diagrams/01a26e9dfd997049/order.svg)

Read this flow before changing [the order API](../../apps/api/src/lib/order-routes.ts) or [model](../../apps/api/src/lib/order.ts). The request supplies a market, USD value at the reference mark, side, assumed fee and maximum adverse cost. The API validates the order, limits demand and looks up the market in the cached CoinGecko catalog before fetching expensive details. CoinGecko derivatives supply a reference. Each Solana mint needs its own identified pool and matching price and depth. FairMark compares equal quantities and checks a size ladder. The public contract returns order-specific results. Charts and underlying observations stay in the display client. Missing or old inputs must never appear as an acceptable fill.

- `POST /api/v1/check` accepts strict JSON. `market` is a CoinGecko RWA ID, `side` is buy or sell, `sizeUsd` is $1–$10M, `feeBps` is 0–1,000 (default 0) and `limitBps` is 0–3,500 (default 100). A case-sensitive Solana mint pin is mandatory on sells. Unmatched pins never select a substitute.
- Reconcile recent (15 minutes) perpetual prints using the existing square-root open-interest weighted median and low-OI exclusions. Require at least two eligible prints. Block absent marks, stale fallback, unknown depth, unit gaps over 35%, and orders at or above 5% of pool TVL. Warn from 1%, on symbol collisions or authority risks. Block above the user's adverse-cost limit. Rank measurable, unblocked candidates first and retain blocked rows for inspection.
- For mark M and USD size S, compare q=S/M tokens. Given matched pool spot P and total two-sided TVL L, use balanced constant-product reserves L/(2P) and L/2. With d=+1 for buy and −1 for sell, x=2qP/L, f=feeBps/10,000, estimate total cash qP/(1−d·x) × (1+d·f). Adverse USD cost is d × (cash−S). Positive means worse than mark. Cap neither impact nor cost. Compare limits before display rounding. Fee is an assumed external charge on cash. Active liquidity, token ratios, transfer restrictions, concentrated liquidity, redemption, network fees and executable routes can differ. These estimates never sign orders.
- Browser at [fairmark.trade](https://fairmark.trade) needs searchable markets, saved watchlist, reference and time series, issuer and venue inspection, editable side, size, fee and cost limits, visible risk reasons, and a way to reproduce the decision through an API playground. Show data credits and age. Clear superseded checks immediately. A partial response, empty market or outage must be legible on a phone.
- [Track rules](https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data) require one track per project. The browser and API work is new on December 13. Preserve the prior Seeker release and handle any entry change separately. [CoinGecko licensing](https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses) informs the product boundary. Offer workflow software. Do not sell a feed.

## Acceptance and rollout

Exercise both directions with independently calculated amounts, risk boundaries, stale and missing evidence, pinned sells, route validation, provider failure, throttling and no raw data in v1. Check [order tests](../../apps/api/src/lib/order.test.ts) and existing API suite. Deploy the API first on [Hetzner](../../infra/mkr/README.md), verify legacy, healthy and invalid requests, then ship the browser and verify desktop and mobile against production. Roll back to the tagged previous image on regression.
