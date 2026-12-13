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
