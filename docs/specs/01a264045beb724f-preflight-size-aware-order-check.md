---
date: 2026-12-11
status: implemented
type: feature
---

# FairMark Size-Aware Preflight Check

## Problem and Goal

The consensus engine in [`consensus.ts`](../../apps/api/src/lib/consensus.ts) ranks every Solana mint for a ticker at a fixed `REFERENCE_TRADE_USD = 1000` notional. A trader committing `$250` and a trader committing `$25,000` therefore receive the identical ranking, even though pool depth — not the quoted price — decides which mint is actually cheaper once impact is paid.

FairMark also had no single answer to the only question a trader asks before signing: *should I buy this mint, at this size, right now?* The app could show dispersion, traps, and rankings, but left the judgement to the reader.

This spec adds a size-aware preflight check that turns a reconciliation into a decision: **ALLOW**, **WARN**, or **BLOCK**.

## User and Business Outcome

- One verdict per order size, naming the mint to buy and the net edge after estimated impact.
- The ranking becomes defensible at the size the user is actually trading, including the case where the cheapest mint is too thin to fill.
- Execution stays the monetisable surface (swap routing). The check is not resold as a data feed: the CoinGecko Analyst licence permits commercial products with attribution but prohibits redistributing or syndicating the data or API access, and public redistribution of derived datasets requires a custom Enterprise agreement.

## Scope and Non-Goals

### In Scope

- Size-aware evaluation of every priced Solana mint in an existing reconciliation.
- Verdict, reasons, estimated slippage, impact as a share of pool liquidity, and net edge after impact.
- Optional pin to a specific mint address or ticker.
- Query validation on the public route; unchanged response shape when `size` is absent.

### Non-Goals

- Push notifications and alert delivery (next feature).
- Authentication, quotas, paid tiers, or public data resale.
- Multi-router executable quoting (Jupiter, Titan, DFlow) — the check uses CoinGecko pool liquidity today.

## API Contract

`GET /api/rwa/:id?size=<usd>&mint=<address|symbol>`

| Parameter | Type | Rules | Effect |
| --- | --- | --- | --- |
| `size` | USD notional | `z.coerce.number().positive().max(10_000_000)`; invalid values return `400` | Adds the `preflight` block sized to this notional |
| `mint` | mint address or ticker | Optional, case-insensitive | Pins the recommendation instead of choosing the best mint |

Without `size`, the route returns exactly the previous payload, so shipped `v1.0.1` clients are unaffected.

### Decision Rules

| Decision | Trigger |
| --- | --- |
| `BLOCK` | `abs(bpsVsConsensus) > 3500` (unit/scale mismatch such as 1g gold against a 1oz mark); or order is `>= 5%` of pool liquidity; or no priced Solana mint exists |
| `WARN` | order is `>= 1%` of pool liquidity; or pool depth is unknown; or net edge after impact is negative; or the ticker is shared by several issuers |
| `ALLOW` | priced within consensus at this size with verified depth |

Net edge is recomputed per mint as `-bpsVsConsensus - estimateSlippageBps(liquidityUsd, sizeUsd)`, reusing the same constant-product approximation as the engine.

## Mobile Surface

The trade sheet in [`apps/mobile/app/rwa/[id].tsx`](../../apps/mobile/app/rwa/[id].tsx) requests the reconciliation at the selected preset notional whenever the sheet opens, selecting only the `preflight` block. [`trade-receipt.tsx`](../../apps/mobile/components/trade-receipt.tsx) renders a single guardrail row — `Preflight $50` with the verdict and the first reason — tinted lime for `ALLOW`, amber for `WARN`, and crimson for `BLOCK`. When no verdict is available the row is omitted, so the receipt never claims a check that did not run.

Presets are small by design (`$10`–`$100`), so most verdicts will read `ALLOW` on thin-notional impact alone; the row exists to surface price-versus-consensus, which is independent of size.

## Diagram: Preflight Request Flow

![Preflight request flow](./diagrams/01a264045beb724f/preflight-flow.svg)

This diagram shows how a trade size becomes a verdict. Read it when changing the route contract, the decision thresholds, or the slippage model.

- Main entities: the mobile trade sheet supplies a notional; the Hono route validates it; `reconcileRwaMarket` produces the consensus mark and ranked mints; `buildPreflight` re-prices those mints at the requested size; CoinGecko supplies venues, issuer mints, and pool depth.
- Flow: 1. Trader enters a notional. 2. The route validates `size` with zod. 3. The engine reconciles venues and ranks mints at its reference notional. 4. `buildPreflight` recomputes slippage and impact at the requested size and applies the decision rules. 5. The route returns the unchanged payload plus a `preflight` block.
- Failure/edge paths: an invalid `size` returns `400` before any upstream call; a missing `size` skips the block entirely; unpriced mints are dropped from the candidate set and produce `BLOCK` with `recommended: null`; unknown pool depth degrades to `WARN` rather than claiming a fair fill.
- References: [preflight.ts](../../apps/api/src/lib/preflight.ts), [preflight.test.ts](../../apps/api/src/lib/preflight.test.ts), [route](../../apps/api/src/index.ts), [consensus.ts](../../apps/api/src/lib/consensus.ts), [success story](../stories/01a264045beb724f-preflight-shipped.md).

## Acceptance Criteria

- `GET /api/rwa/:id?size=2000` returns a `preflight` block whose `recommended` mint is ranked by net edge at `$2,000`, not at `$1,000`.
- The same request without `size` returns the pre-existing payload byte-for-byte in shape.
- An invalid `size` (`abc`, `0`, `-5`, `99999999`) returns `400` without calling CoinGecko.
- A mint whose price deviates more than `3500` bps is never recommended as a discount; it is blocked as a unit/scale mismatch.
- The trade sheet shows the verdict for the selected preset and omits the row when no verdict exists.
- Non-CSS, non-Markdown source files stay under 420 LOC.

## Test Plan

- `apps/api/src/lib/preflight.test.ts`: size flip on a thin pool (`WARN` at `$200`, `BLOCK` at `$1,000`); cheaper-but-thin mint loses to a deeper mint as size grows; unit/scale mismatch blocks; unknown depth warns with a null edge; explicit mint pinning; `BLOCK` with no recommendation when nothing is priced.
- `apps/api/src/lib/consensus.test.ts`: unchanged engine behaviour at the reference notional.
- `apps/mobile/lib/api.test.ts`: `describePreflight` maps each decision to its tone, falls back to the no-quote reason, and returns `null` for a missing block.
- `apps/mobile/components/trade-sheet.test.tsx`: the receipt renders `Preflight $50` with `WARN · Costs 63 bps above global consensus`, and renders nothing when the block is `null`.
- Manual smoke test: `PORT=8812 node dist/index.js`, then `curl 'http://127.0.0.1:8812/api/rwa/nvidia?size=2000'` returns `NVDAX` with a `WARN` verdict and populated `alternatives`.
