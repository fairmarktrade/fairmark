---
date: 2026-12-13
type: research
status: recommendation
---

# What FairMark should match in a professional trading terminal

Use **TradingView Lightweight Charts** for a selected Solana pool once FairMark can identify its exact units, timestamps and data rights. First make it possible to tell whether two issuers deliver comparable exposure, whether an order can be priced now, and how the estimate differs from an independent route quote.

This is a product recommendation. The [current terminal](https://fairmark.trade), [order API](https://fairmark.trade/developers) and [implementation spec](./specs/01a26e9dfd997049-trading-terminal.md) still describe simulations. Research and measurements below were made on December 13, 2026. All online references were checked that day.

## What the product should do especially well

A treasury operator wants $1,000 of Nvidia exposure on Solana. They need to identify the mint, know what that quantity represents, compare obtainable exposure after costs, identify restrictions and explain a decision to a reviewer. A seller already owns a particular mint. Substituting another issuer is never a valid exit.

The [Long Tail brief](https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data) prioritizes accurate calculations and visible risk, and permits external data alongside core CoinGecko inputs. Keep CoinGecko central for discovery, token identities, pool selection, history and the derivatives reference. Use issuer records for unit conversions and a router for a second opinion on size. Name the reference **perpetuals median**. It can diverge from both the underlying cash market and a token's redemption value.

## Production baseline

**Two catalog reads.** From [the public market list](https://fairmark.trade/api/markets), subtract each row's `lastUpdated` from the HTTP response date. All 80 rows had parseable timestamps. Percentiles use nearest rank.

| UTC on Dec 13 | Youngest | Median | 95th percentile | Over 15 minutes |
| --- | ---: | ---: | ---: | ---: |
| 10:07:42 | 142 s | 142 s | 414,782 s | 15 of 80 |
| 10:09:14 | 104 s | 104 s | 414,874 s | 15 of 80 |

All 15 older rows in the second read had a positive price. The oldest summary was dated September 17. These are aggregate summary timestamps on a Sunday. They do not measure last-trade time, order-input freshness or a provider outage. Inactive markets can legitimately carry old observations. Show the observation age, distinguish inactive and unavailable, and exclude stale observations from live mover rankings.

The [catalog](../apps/api/src/web/catalog.ts) can refresh after a check once 90 seconds pass. The [legacy provider](../apps/api/src/lib/provider.ts) can serve an expired entry on error. The [order path](../apps/api/src/lib/trading-market.ts) uses separate caching with expired fallback disabled. It can still accept a qualifying perpetual print up to 15 minutes old. Its parsed [pool](../apps/api/src/lib/trading-pool.ts) has no event timestamp. **Cache lifetime and observation age measure different things.**

**Seven order simulations.** Between 10:06:39 and 10:06:43 UTC, send one sequential `POST /api/v1/check` per market, buy $1,000 at the mark, 100 bps maximum cost, zero assumed fee, no pin. All returned HTTP 200. Client elapsed time ranged from 635 to 954 ms with a median of 767 ms. Network and cache state were uncontrolled. The only top-level timing field was `checkedAt`, the server calculation time.

| Market ID | Listings compared | Numeric cost | Selected result | Round trip |
| --- | ---: | ---: | --- | ---: |
| gold | 6 | 4 | WARN | 767 ms |
| nvidia | 4 | 2 | WARN | 766 ms |
| circle-internet-group | 4 | 1 | WARN | 706 ms |
| spdr-s-p-500-etf-trust | 3 | 2 | WARN | 954 ms |
| tesla | 4 | 2 | WARN | 635 ms |
| apple | 4 | 2 | WARN | 813 ms |
| microsoft | 3 | 1 | BLOCK | 819 ms |

Of 28 rows, 14 had no numeric estimate. Eight lacked a matched pool, three breached the depth limit, three exceeded the unit-gap threshold. Five additional rows had a price but exceeded the cost limit. Nine rows returned warnings. Four of seven selected rows included unknown authority information. This small, deliberately chosen sample tests product states. It cannot establish typical coverage, execution accuracy or savings. Separate an unavailable comparison from a policy violation in both the UI and API.

## Two attempts to break the current model

**A price gap can be a unit conversion.** The [order model](../apps/api/src/lib/order.ts) compares the same quantity across issuers and blocks price gaps above 35%. [xStocks' multiplier documentation](https://docs.xstocks.fi/developers/multipliers) and [Solana's scaled amount guide](https://solana.com/docs/tokens/extensions/scaled-ui-amount/integration-guide) explain how a raw balance can remain constant as the economic units it represents change. [Ondo's NVDA disclosure](https://app.ondo.finance/assets/nvdaon) and [Kraken's risk disclosure](https://www.kraken.com/legal/xstocks) also distinguish economic exposure from equity ownership. [SEC staff](https://www.sec.gov/newsroom/speeches-statements/corp-fin-statement-tokenized-securities-012826-statement-tokenized-securities) describe several legal structures. Product labels alone cannot prove equivalent rights.

I ran the compiled order engine with a hypothetical $100 reference, two venues, one $100M balanced pool, no fees or authority warnings, and a $1,000 buy with a 100 bps limit. Assume the pool quotes a unit worth 1.02 shares at $102. No economic premium exists.

| Inputs | Quantity before impact | Modeled cost | Result |
| --- | ---: | ---: | --- |
| Current common $100 mark against $102 pool | 10 raw units | $20.02 | BLOCK |
| Reference adjusted to $102 per raw unit | 9.803922 raw units | $0.02 | ALLOW |

A second synthetic case at 0.98 shares per unit and $98 generated an apparent $19.98 benefit. The adjusted case cost $0.02. This demonstrates sensitivity to units. It does **not** establish that a specific live CoinGecko price is unadjusted. Confirm the basis for each field before conversion. Applying the multiplier twice creates the same class of error. Store mint, issuer, decimals, price basis, exposure ratio, effective time and source. If equivalence is unknown, show a separate row and withhold the ranking. Preserve original units on historical events.

**The market clock misses closures.** Calling [getMarketSessionStatus](../apps/api/src/lib/session.ts) with `2026-12-24T19:00:00Z` and `2026-12-25T17:00:00Z` returned “US Cash Open” in both cases. [NYSE](https://www.nyse.com/trade/hours-calendars) and [Nasdaq](https://www.nasdaq.com/market-activity/stock-market-holiday-schedule) list the December 24 early close at 13:00 ET and the December 25 holiday. The December 23 noon ET control returned the expected regular session. Replace weekday inference with dated exchange schedules and expiry checks. Display cash session, issuer issuance/redemption status and Solana pool activity separately. [xStocks](https://xstocks.com/partners/learn) explains why a secondary market can trade when primary redemption is closed. Handle holidays, half days, daylight saving changes, halts and unknown schedules.

## What worked elsewhere, what failed and how to measure it here

| Evidence | Decision for FairMark | Test |
| --- | --- | --- |
| [Robinhood Q2 2026](https://investors.robinhood.com/news-releases/news-release-details/robinhood-reports-second-quarter-2026-results) reported Legend passed $100M annualized revenue about 18 months after launch. This is a company run rate. Incremental profit and the contribution of any individual feature are unknown. | A dedicated desktop workflow deserves a test. Keep it focused on repeat decisions instead of counting available widgets. | Compare week-two returns and minutes per reviewed exception with the existing terminal. |
| [Kraken, March 2026](https://blog.kraken.com/product/xstocks/real-adoption-of-tokenized-stocks) reported over $20B cumulative xStocks volume across centralized and decentralized venues. That figure says little about depth on a particular Solana pool. | Show available size for the selected mint and side. Preserve the issuer on every scenario. | Track how often the top nominal price loses after size and fees, and how often the route is unavailable. |
| [Coinbase Advanced](https://help.coinbase.com/en/coinbase/trading-and-funding/advanced-trade/dashboard-overview) saves chart preferences per market and some ticket settings per browser. [Kraken's TradingView workflow](https://support.kraken.com/articles/trade-from-tradingview) synchronizes a chart preview line with the ticket. These are documented features. Causal UX gains remain unmeasured. | Save interval and layout by instrument. Selecting a mint links the chart, order, pool and size curve. Let a draggable limit edit a simulation with explicit recheck. Clear incompatible quantities on a symbol switch. | Time a cold check, a second issuer and a replay. Switching symbols must never reuse the previous mint, quote or units. |
| [TradingView alerts](https://www.tradingview.com/support/solutions/43000548327-will-alerts-work-if-tradingview-is-not-open-on-the-computer/) run on servers. The [FCA's 2024 experiment](https://www.fca.org.uk/publications/fca-research/research-note-digital-engagement-practices-trading-apps-experiment) with over 9,000 consumers found that engagement techniques can increase trading frequency and risk-taking. | Offer opt-in cost, depth, issuer-pause and data-loss alerts with recovery messages. Keep the existing tab-only watch clearly labeled. Avoid incentives to trade more. | Close the browser, cross a limit, reconnect and verify one incident, one recovery and no duplicates. Count useful alerts and false positives. |
| [Bachu, Wan and Moallemi](https://arxiv.org/abs/2405.00537) reported 4–5 bps average improvement in their auction study. The [conference paper](https://caaw.io/2025/papers/CAAW25_paper_13.pdf) studied Ethereum WETH/USDC during two months in 2023 and includes Uniswap Labs authors. | Measure a matched benchmark. Never carry the reported benefit across to Solana equities. Use the [SEC's execution quality summaries](https://www.sec.gov/newsroom/press-releases/2024-32) as a reporting design example only. | Report sample count, unpriced fraction, median and tail error by size, side and session. Separate model, quote and observed fill. |
| [Coinbase's November 2021 incident](https://www.coinbase.com/blog/incident-post-mortem-november-19-2021) followed inconsistent propagation of a precision change. Credits were 100 times or one hundredth of the intended amount for affected users. | Version all conversion inputs together. Invalidate old checks on a multiplier or decimals change. | Replay a split, dividend, stale client, mixed metadata versions and an already-adjusted feed. Unknown basis cannot win. |
| [FINRA's 2021 Robinhood settlement, pp. 4–5](https://www.finra.org/sites/default/files/2021-06/robinhood-financial-awc-063021.pdf) describes the March 2020 outage that prevented customers from trading. [Coinbase feed documentation](https://docs.cdp.coinbase.com/exchange/websocket-feed/overview) warns of dropped or reordered messages. | [FairMark health](https://fairmark.trade/health) checks process availability. Add separate indicators for catalog, pools, mark, quotes and alerts. Make recovery visible. | Force a dropped connection, missing history, 429, out-of-order event and provider timeout. No stale check can acquire a new green status by reconnecting. |

## TradingView decision

| Option | What it delivers | When to choose |
| --- | --- | --- |
| Existing [SVG renderer](../apps/api/src/web/chart.ts) | Server-rendered aggregate history, crosshair and keyboard support. No browser chart dependency. | Retain as fallback while verifying units, history and licensing. |
| [Hosted widget](https://www.tradingview.com/widget-docs/faq/data/) | TradingView supplies its own symbols and prices. It cannot consume FairMark's custom series. | Only for a separately identified reference instrument with verified exchange and delay. Skip for the main chart. |
| [Lightweight Charts](https://www.tradingview.com/free-charting-libraries/) | Apache 2.0, custom series and interactive rendering. FairMark owns the feed, layout, studies, accessibility and alerts. | **Recommended.** Bundle it locally, keep the license, [NOTICE and TradingView link](https://tradingview.github.io/lightweight-charts/docs) plus separate CoinGecko attribution. Keep a keyboard-readable table and test phone gestures. |
| [Advanced Charts](https://www.tradingview.com/charting-library-docs/latest/introduction/) | Rich drawing and indicator tools. The free terms require public, attributed use outside a paywall. It requires a separate data source. [TradingView prohibits redistribution in public repos](https://www.tradingview.com/charting-library-docs/latest/quick-start/). | Reconsider if desk interviews identify drawing persistence or multi-indicator analysis as a decisive blocker. Obtain suitable terms and private artifact storage first. |
| [Trading Platform](https://www.tradingview.com/free-charting-libraries/) | Additional broker-facing order and account tools. Integration and order state still need an operator. | Defer until an execution partner, incident support and order lifecycle exist. |

The strongest argument for Advanced Charts is avoiding years of work on technical analysis. The strongest argument for keeping SVG is that a browser chart needs numeric points. Today's [server presentation](../apps/api/src/web/presentation.ts) deliberately avoids exposing the provider object. [CoinGecko's commercial terms](https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses) distinguish attributed display and paid software from redistribution and resale. Confirm that the specific chart delivery, legacy public routes, derived API outputs and alert payloads are covered before expanding access. A browser header or a different charting library cannot grant data rights.

### What the trader should see

1. **Market overview.** Keep aggregate tokenized history as a line. Display latest sample time, currency, instrument and session. Label the perpetuals median as a separate reference. Never infer highs, lows or volume from the existing sampled line.
2. **Selected pool.** Pin the exact mint, network, pool address and token side. Show actual candlesticks and volume, 1m / 5m / 15m / 1h / 1d intervals, crosshair, pan, zoom, reset and latest trade age. Distinguish the interval from the visible range. Show gaps for missing observations. If the pool changes, request fresh history.
3. **Order panel.** Show spend or quantity basis, issuer, route time, expected net exposure, explicit fees, minimum received if provided, confidence and expiry. Compare quote sizes on a cost curve. Only label real resting orders as an order book. Never manufacture bids or asks from total liquidity.
4. **Review.** Save a dated decision receipt with assumptions, policy version, input ages and reason codes. Preserve the original and provide a separate recheck. For consented historical fills, compare against the contemporaneous decision and separate delay, impact, fees and residual. Retain only permitted fields.

## Live data without a false promise

[CoinGecko's WebSocket reference](https://docs.coingecko.com/websocket) lists pool trades and candles. It does not list a direct stream for FairMark's RWA perpetuals basket. [Pool candles](https://docs.coingecko.com/websocket/onchainohlcv) can update in roughly one second on active pools. That is a best case. WebSocket is a beta service excluded from the platform SLA. Its candle time is the **start of the bar in seconds**. The [trade channel](https://docs.coingecko.com/websocket/onchaintrade) uses **milliseconds** for its update timestamp. Neither a heartbeat nor a new page render proves a new trade.

- Load matching historical bars and subscribe on the server. Share subscriptions by pool, interval and side. Buffer during snapshot loading, merge by candle identity, accept corrections to the current bar, and reconcile gaps against overlapping historical bars. Do not assume Coinbase-style sequence numbers exist on another provider. Distinguish quiet trading from a dead connection.
- Show a timestamp beside each price and a separate last successful refresh. Return explicit availability, event time if known, fetch time, calculation time, quote expiry and model version for the relevant order. Unknown event time stays unknown. Preserve the existing public contract or version breaking changes. On loss of data, mark degraded immediately, pause dependent checks, try a bounded refresh and reconcile before restoring live status.
- Start with one visible pool per user. Unsubscribe after the last viewer leaves, except for explicit server alerts. Track credits by feature, queue age, missed updates, delayed checks, quote errors and reconnects. Cap spending and switch to labeled snapshots before exhausting the budget.

[CoinGecko bills 0.1 credit per response](https://docs.coingecko.com/websocket). A sustained average of one response each second for 30 days consumes **259,200 credits**. Two such streams consume **518,400**, above the [listed Analyst allowance of 500,000](https://www.coingecko.com/en/api/pricing) before REST. At one response every ten seconds the first example falls to 25,920. Actual rates depend on market activity and subscriptions. Measure them for a week. Do not subscribe every browser to every market. Check plan entitlement separately from any temporary contest access.

## Quote comparison and release order

The [current estimator](../apps/api/src/lib/order.ts) uses balanced constant-product reserves. [Raydium documents](https://docs.raydium.io/algorithms/slippage-and-price-impact) how concentrated-liquidity impact depends on the ticks crossed. TVL alone cannot recover that curve. The [14 previous arithmetic checks](./stories/01a26e9dfd9a7d98-trading-release.md) establish formula consistency only.

[Jupiter's order reference](https://developers.jup.ag/docs/api-reference/swap/order) supports obtaining a quote by omitting the taker and currently lists only exact input. FairMark currently models fixed output for buys. A $1,000 spend and a purchase of $1,000 worth of exposure at the reference are different experiments. Use these two explicit workflows.

- **Buy with a budget.** Compare identical raw USDC inputs at the same time. Convert the net tokens received into validated exposure and compare cost per exposure unit. Value USDC explicitly in USD or keep the reference in USDC. For the existing fixed-output check, compare only with a supported fixed-output route or reprice the model at the quoted output with the same fee basis. Record exclusions.
- **Sell holdings.** Pin the exact mint and raw quantity. Compare net proceeds for that quantity. Do not implicitly switch issuers, include route fees twice or treat a minimum-output bound as an additional fee. Quote expiration, transfer constraints, network costs and actual settlement remain separate.

### Proposed gates, in priority order

| Priority | Deliverable | Release criterion |
| --- | --- | --- |
| 0 | Reliable price labels, calendar and units | No stale or unknown source marked live. Both holiday fixtures pass. Unverified conversions cannot win. Missing data, cost breach and issuer restriction are distinguishable. |
| 1 | Compare model and router in parallel without signing | Start with three liquid and three thin markets, two sides, three sizes, three sessions and ten observations per combination. That gives 1,080 planned attempts. Count missing routes in the denominator. Report median and p95 absolute error in bps and cases where the model passes but the route breaches the limit. Investigate every such case before enabling automatic ranking for that segment. |
| 2 | Interactive pool chart and linked ticket | Test a disconnect, reconnect, sparse trading, duplicate bars and rapid market switches. Zero mixed-mint charts and zero missed gaps in replay. Target p95 below one second from server receipt to paint. Measure provider age separately. Keep the existing renderer available for rollback. |
| 3 | Alerts and desk review | Deliver one deduplicated warning and recovery per incident with the tab closed. In a timed trial at least 8 of 10 participants should identify the correct mint, age, net amount and reason within 30 seconds without prompting. Compare with the current workflow. |

These product tests set proposed targets. Neither industry benchmarks nor measured results are available for this workflow. A router quote remains indicative. Use matched historical transactions with permission to validate realized results before claiming fill quality or money saved.

### Business decision

Keep individual analysis free. Test the [proposed $49 desk offer](./01a26e9dfd9a7a8a-desk-economics.md) on shared limits, approval history, alerts and dated review receipts. At $100,000 of reviewed monthly volume the price equals 4.9 bps. The unrelated Ethereum auction result cannot justify the offer. Alternatively a desk valuing review time at $60 per hour must save 49 minutes a month. Deduct measured data, delivery and support costs. Do not count unexecuted price gaps as revenue or savings.

Keep the existing pilot threshold of three week-two returns and two explicit commitments from ten desks. If customers primarily want embedded checks, test an integration with a wallet team before investing in more chart features. If the majority need drawings and studies for daily work, revisit Advanced Charts under suitable terms. If data rights or forecast usage exceed budget, keep attributed snapshots and narrow the streaming scope.

## Unresolved

Confidence is high on observed timestamps, holiday failures, the charting product boundaries and the mismatch between quote modes. Confidence is lower on actual unit normalization across feeds, likely latency in thin markets, achievable execution error, data licensing scope for a particular integration and willingness to pay. No controlled user study, commercial agreement review, live swap, fill benchmark or month-long load test was performed.
