---
date: 2026-12-06
---

# FairMark RWA Consensus & Seeker Execution Specification

## Problem and Goal

Tokenized equities, ETFs, and commodities on Solana suffer from issuer fragmentation, ticker symbol collisions, off-hours price dispersion, and fake open-interest derivative venues. A single underlying equity such as NVIDIA spans 14 global tokens across issuers on CoinGecko, with 4 active SPL mints on Solana (`NVDAON`, `NVDAX`, Backpack `NVDA`, Securitize `NVDA`) and multiple issuers printing identical symbols. During weekend gaps and extended 23/5 sessions, simultaneous quotes diverge by over 4%, thin Solana mints trade nearly 400 bps above global consensus, and low-OI perp venues report over $1M in 24h volume atop $500 of actual open interest.

FairMark solves this on Solana Seeker by computing an open-interest-weighted trimmed-median Global Consensus Mark across 70+ global venues via a server-side CoinGecko proxy, ranking every Solana SPL mint by slippage-adjusted net edge, surfacing phone-native Android triggers (Home Widget, Share Sheet, Text Selection, Clipboard), and enabling one-tap Seed Vault execution.

## User and Business Outcome

- Eliminate accidental swaps into thin or mispriced SPL stock mints during off-hours and weekend trading.
- Protect traders from colliding ticker symbols and fake-OI derivative traps without exposing CoinGecko API keys in client binaries.
- Turn Solana Seeker into a dedicated hardware utility through `.skr` identity verification, Seeker Genesis Token (SGT) badging, native Android Share Sheet resolution, and a live home-screen widget.

## Scope and Non-Goals

### In Scope

- Server-side Hono proxy (`apps/api`) with TTL + stale-while-revalidate caching and zero client-side API key exposure.
- Cross-venue Consensus Mark engine: OI-weighted trimmed median, recomputed basis `(mark - index) / index`, staleness filter, fake-OI trap filter, and symbol collision detector.
- Slippage-adjusted Solana SPL mint ranker integrating CoinGecko `/rwas/{id}`, `/derivatives`, `/coins/markets`, and Analyst Pro `/onchain` pools & Solana Wallet API.
- Native Seeker Android app (`apps/mobile`) using Expo SDK 58, `@solana-mobile/seeker-connect-react-native`, `@solana/kit`, `@solana-program/memo`, Android Home-Screen Widget (`FairMarkWidgetProvider.kt`), `ACTION_SEND` Share Sheet, and `ACTION_PROCESS_TEXT`.
- Dual execution paths: compact Version 0 Jupiter swap on Mainnet and on-chain FairMark Consensus Proof Memo transaction on Mainnet or Devnet (verifiable with Devnet Fake Wallet).

### Non-Goals

- Custodial key management or server-side transaction signing (all signing happens exclusively inside Seeker Seed Vault or user-approved MWA wallets).
- Cross-chain bridging or perpetual margin order execution directly inside the MVP.
- Embedding any CoinGecko API credentials inside the Android APK or git repository.

## Architecture Diagrams

### Diagram: System Context

![System Context](./diagrams/01a246a3947973bd/context.svg)

This diagram shows the system boundary between the Seeker device, Android OS native triggers, FairMark's Hono proxy, CoinGecko APIs, and Solana execution rails. Read it when onboarding to the repo, auditing secret isolation, or extending native Android triggers.

- Main entities: `Android OS Surfaces` captures `ACTION_SEND`, `ACTION_PROCESS_TEXT`, and home-screen widget taps and routes deep links into `FairMark Mobile`; `FairMark Proxy API` holds the CoinGecko API key server-side with SWR caching and exposes normalized JSON; `Seeker Seed Vault` signs Version 0 transactions via Seeker Connect / MWA and broadcasts to Solana RPC.
- Flow: 1. Trader shares a tweet, selects `$NVDA`, or taps the pinned widget. 2. Android routes `fairmark://resolve?text=...` into `FairMark Mobile`. 3. Mobile queries `FairMark Proxy API` (never calling CoinGecko directly with keys). 4. Proxy aggregates CoinGecko + Jupiter + `.skr`/SGT RPC checks. 5. Trader approves swap or Memo proof inside Seed Vault.
- Failure/edge paths: If `COINGECKO_API_KEY` is absent on the proxy, `apps/api` automatically degrades to public fallback endpoints while preserving consensus math and mint price comparison (disabling only Analyst-gated pool TVL and Solana Wallet API balances). If Mainnet funds are unavailable during judge evaluation, switching cluster to Devnet keeps the full Seed Vault / Fake Wallet flow testable via on-chain Memo attestations.
- References: [API entrypoint](../../apps/api/src/index.ts), [CoinGecko client](../../apps/api/src/lib/coingecko.ts), [Android config plugin](../../apps/mobile/plugins/with-fairmark-android.js), [Seeker wallet provider](../../apps/mobile/components/seeker-wallet-provider.tsx), [MVP delivery story](../stories/01a246a3948c78b9-seeker-mvp-delivery.md).

### Diagram: Reconciliation and Execution Flow

![Reconciliation Flow](./diagrams/01a246a3947973bd/reconciliation-flow.svg)

This diagram shows the exact request, filtering, ranking, and Seed Vault signing sequence from a ticker share or asset tap to on-chain confirmation. Read it when modifying consensus math, fake-OI trap heuristics, or Jupiter/Memo signing payloads.

- Main entities: `FairMark Mobile` handles UI rendering, deep-link routing, and Seed Vault signing; `FairMark API` executes parallel CoinGecko fetches and deterministic consensus calculations; `CoinGecko API` supplies issuer census, derivative markets, and Solana DEX pool depth; `Seed Vault / RPC` signs and confirms Version 0 transactions.
- Flow: 1. Mobile calls `GET /api/rwa/:id`. 2. API fetches issuer tokens, derivative venues, and per-mint prices/pools in parallel. 3. Consensus engine trims outlier venues, excludes stale/fake-OI venues, recomputes basis from `(mark - index) / index`, detects symbol collisions, and ranks Solana mints by slippage-adjusted bps. 4. User taps Swap (Mainnet) or Stamp Consensus Proof (Devnet/Mainnet). 5. Mobile requests a compact Version 0 swap transaction or builds a Memo instruction and delegates signing to Seeker Connect.
- Failure/edge paths: Raw venue `funding_rate` and `basis` fields suffer cross-venue scale mismatches, so the engine ignores raw basis strings and recomputes basis directly from numeric mark and index prices. Transactions are kept compact Version 0 because Seeker Seed Vault rejects oversized Transaction V1 payloads.
- References: [Consensus engine](../../apps/api/src/lib/consensus.ts), [Consensus tests](../../apps/api/src/lib/consensus.test.ts), [Ticker resolver](../../apps/api/src/lib/resolver.ts), [Solana helper](../../apps/api/src/lib/solana.ts), [SKR staking PDA reader](../../apps/api/src/lib/skr-staking.ts), [TradeSheet execution modal](../../apps/mobile/components/trade-sheet.tsx).

## Data Model and API Contract

| Endpoint | Purpose | Caching |
| --- | --- | --- |
| `GET /health` | Service status, CoinGecko mode, 23/5 session phase, cache hit/miss stats | No cache |
| `GET /api/markets` | Tokenized RWA catalog + 23/5 TradFi session status | 90s TTL + SWR |
| `GET /api/rwa/:id` | Global Consensus Mark, ranked Solana mints, fake-OI traps, 7d sparkline | 45s–600s component TTLs + SWR |
| `GET /api/widget/summary` | Featured Seeker Home Widget + landing live spread summary | Uses cached reconciliations |
| `GET /api/resolve?text=...` | Extracts `$CASHTAG`, base58 SPL mint, or issuer alias from shared text | Uses cached `/rwas/list` |
| `GET /api/identity/:address` | Resolves `.skr` domain, Token-2022 SGT hardware status, liquid + staked + unstaking `SKR` | 120s TTL |
| `GET /api/wallet/:address` | CoinGecko Solana Wallet API token balances (Analyst Pro) | 60s TTL |
| `GET /api/wallet/:address/rwas` | Enriched Solana RWA + priced `Seeker (Staked)` balances and wallet PnL | 60s–180s TTL |
| `GET /api/swap/quote` & `POST /api/swap/build` | Fetches Jupiter Mainnet quote and builds compact Version 0 swap TX | No cache |
| `GET /`, `/privacy`, `/terms` | Carbon Monolith live spread landing page and dApp Store legal pages | Static/in-memory HTML |

## Acceptance Criteria

- Every data-bearing screen and the native Android home-screen widget renders visible `"Data by Coingecko API"` attribution.
- Zero CoinGecko API keys exist in `apps/mobile`, generated Android assets, or git history.
- Consensus math excludes stale venues and fake-OI traps (volume/OI ratio anomalies) and ranks Solana mints by slippage-adjusted bps vs Global Consensus Mark.
- Sharing text containing `$NVDA` or an SPL mint from another Android app launches `fairmark://resolve` and navigates directly to the reconciled RWA screen.
- All non-CSS, non-Markdown source files remain under 420 LOC and pass `tsc --noEmit`, ESLint (zero warnings), Prettier, and Vitest.

## Test Plan

- Backend unit tests (`apps/api/src/lib/consensus.test.ts`): OI-weighted trimmed median consensus, fake-OI trap exclusion, edge-case helpers, `$CASHTAG`/mint text resolution, and 23/5 US market session classification.
- Mobile unit and component tests (`apps/mobile/lib/api.test.ts`, `apps/mobile/components/market-row.test.tsx`, `apps/mobile/components/mint-card.test.tsx`, plus Solana Mobile wallet/network provider suites): USD/bps formatting, BEST_MINT vs THIN_DEPTH verdicts, symbol collision warnings, widget pin badges, and Seeker Connect network switching.
- Physical device verification: Build standalone release APK (`assembleRelease`), install on physical Solana Seeker (`<SEEKER_DEVICE_SERIAL>`), test live data load, home-screen widget, Share Sheet resolution, and Seed Vault signing.
