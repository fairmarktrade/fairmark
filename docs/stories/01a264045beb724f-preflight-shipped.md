---
date: 2026-12-11
type: success
status: validated
related_specs:
  - ../specs/01a264045beb724f-preflight-size-aware-order-check.md
evidence_links:
  - ../specs/01a264045beb724f-preflight-size-aware-order-check.md
  - ../../apps/api/src/lib/preflight.test.ts
---

# Preflight Shipped: Ranking Mints at the Size the Trader Actually Pays

## Context

FairMark ranked competing Solana mints against a 69+ venue consensus mark, but always at a fixed `$1,000` reference notional (`REFERENCE_TRADE_USD`). The API already accepted a trade size in `estimateSlippageBps`, yet nothing ever passed anything but the default.

## Bet

If FairMark answers *"at my size, which mint, and is it fair?"* with one verdict instead of a table, the product stops being a dashboard. That matters because the comparison surface is being commoditised: Jupiter Mobile shipped cross-issuer discovery on 2026-10-27, in the same dApp Store, with wallet and execution attached.

## What Worked

- **Reuse over rewrite.** `estimateSlippageBps(liquidityUsd, tradeUsd)` was already parameterised. The new module re-prices existing candidates instead of recomputing consensus, so the change is additive and the engine stayed untouched at 419 LOC.
- **A new module respected the LOC cap.** `consensus.ts` sat one line under the 420-line limit, which forced the logic into [`preflight.ts`](../../apps/api/src/lib/preflight.ts) — better ownership anyway.
- **Backwards compatibility by construction.** Without `size`, the route returns the previous payload, so the live `v1.0.1` client keeps working.
- **Real data validated the model.** Live `GET /api/rwa/nvidia?size=2000` recommended `NVDAX` (`xStocks`) at `-46.1 bps`, `5.5 bps` impact, `0.06%` of pool depth, with `NVDA` (`Backpack`) and `NVDAON` (`Ondo`) as alternatives. A `$2,000` order is genuinely a rounding error against `$3.6M` of depth; the same call at `$250,000` would flip to `BLOCK`.

## Evidence

- `preflight.test.ts`: 6 cases, including a thin pool that warns at `$200` and blocks at `$1,000` with the identical price — the exact failure the fixed reference notional hid.
- `tsc --noEmit` clean; `npm run build` clean; focused suites `11/11` passing.
- Smoke test on a local build: `/health` `200`, invalid `size` `400`, `?size=2000` returns a populated `preflight`.
- `index.ts` reduced from 443 to 390 lines by extracting the Jupiter swap routes to [`swap-routes.ts`](../../apps/api/src/lib/swap-routes.ts), bringing the entrypoint back under the repo's 420-line cap.
- `v1.0.2` release APK built from a regenerated `android/` prebuild: `versionCode=3`, `versionName=1.0.2`, v2+v3 signed by `CN=FairMark, O=Soona`, permissions limited to `INTERNET`, `VIBRATE`, `ACCESS_NETWORK_STATE`. The Hermes bundle contains `describePreflight` and both `Preflight` strings, confirming the receipt row shipped in the artifact. SHA-256 `2db3de21402012a3ee38d7eb66df01640fdc3ea15c30dfc5869d1103c58c44b3`.

## Reusable Pattern

When a ranking depends on a trade size, do not add a second ranking function. Parameterise the impact model you already have, add a thin decision layer that consumes the existing output, and keep the unparameterised path byte-compatible so shipped clients never break.

## Limits

- The impact model is a constant-product approximation against reported pool liquidity, not an executable router quote. It will overstate impact on concentrated-liquidity pools and understate it in RFQ-only venues.
- Verdict thresholds (`1%` warn, `5%` block) are judgement calls, not backtested values.
- The check has no notion of legal ownership, redemption rights, or custody — the concerns traders rank above price for tokenized equities.

## Follow-Up Check

- Revisit thresholds once real fill data exists: compare preflight `slippageBps` against realised Jupiter fill impact on the same mints.
- If more than a fifth of `ALLOW` verdicts route to a mint that later fails a depth check, the impact model needs concentrated-liquidity handling.
- The trade sheet now passes its preset notional and the receipt renders the verdict row. Presets top out at `$100`, so the next check is whether a larger notional input changes what traders actually do with the verdict.
