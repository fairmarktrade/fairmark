# FairMark — Solana trading terminal and order API

Compare tokenized stocks, ETFs and commodities across Solana issuers. Check an order against a reference mark, inspect impact and fees, and see when depth or token permissions make the result uncertain.

## Trading & Financial Markets with Coingecko Data

New on December 13 for [Long Tail](https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data). The trading engine checks both sides of a fixed-quantity order, matches each price to one Solana pool, tests half and double size and applies a user cost limit. The earlier Seeker release and its mobile preflight remain available. Track selection must respect the one-project rule.

### Check an order

```bash
curl -sS https://fairmark.trade/api/v1/check -H 'content-type: application/json' \
  -d '{"market":"nvidia","side":"buy","sizeUsd":1000,"feeBps":10,"limitBps":100}'
```

[OpenAPI 3.1](https://fairmark.trade/openapi.json) · [Model, limits and failure cases](./docs/specs/01a26e9dfd997049-trading-terminal.md) · [Verification](./docs/stories/01a26e9dfd9a7d98-trading-release.md)

Use a CoinGecko RWA ID. For a sell, pass the exact `mint` from the asset you hold. The size is the USD value of the token quantity at the reference mark. Positive costs are adverse. A negative cost is a modeled advantage against that mark. Missing estimates are null. Read `decision` and `reasons` even on HTTP 200. Estimates use balanced constant-product liquidity and a user-supplied fee. Check issuer terms, mint, actual route and network charges separately. Rate limit is 30 checks per minute per IP across web and API. No account or SDK required.

### Seeker companion


[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white)](https://expo.dev)
[![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)](https://reactnative.dev)
[![Solana Kit](https://img.shields.io/badge/Solana_Kit-Seeker_Connect-9945FF?logo=solana&logoColor=white)](https://docs.solanamobile.com)
[![Hono API](https://img.shields.io/badge/Proxy-Hono_TypeScript-E36002?logo=hono&logoColor=white)](https://hono.dev)
[![CoinGecko API](https://img.shields.io/badge/Data-CoinGecko_API-8DC63F?logo=coingecko&logoColor=white)](https://www.coingecko.com/en/api)



- **Installable Seeker APK (`v1.0.0`, `42.7 MB`, `arm64-v8a`, production-signed):** [Download `fairmark-v1.0.0-seeker.apk` (GitHub Release)](https://github.com/fairmarktrade/fairmark/releases/tag/v1.0.0)
- **Solana dApp Store (`v1.0.1` live — Mainnet Release NFT [`Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3`](https://solscan.io/token/Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3)):** Install on Seeker from the store (`solanadappstore://details?id=com.fairmark.seeker`) or via [fairmark.trade/install](https://fairmark.trade/install). `v1.0.0` was rejected for unused storage permissions ([postmortem](docs/stories/01a2528e131a71b8-dapp-store-permissions-rejection.md))
- **Live Hosted Proxy & Spread Terminal:** [https://fairmark.trade](https://fairmark.trade) ([`/health`](https://fairmark.trade/health) · [`/api/rwa/nvidia?size=2000`](https://fairmark.trade/api/rwa/nvidia?size=2000) · [Privacy](https://fairmark.trade/privacy) · [Terms](https://fairmark.trade/terms))

*Data by Coingecko API* is attributed on every screen, splash, and widget; computed marks, rankings, and trap labels are disclosed as FairMark calculations.

---

## Why FairMark Exists

On Solana, one stock ticker splits across multiple competing SPL mints (`xStocks`, `Ondo`, `Backpack`/`Sunrise`, `PreStocks`). Roughly **60% of tokenized-equity volume trades after Wall Street closes**, when issuer RFQs drop to thin pools and identical tickers diverge up to **`+2,755 bps`** (`$27.50` saved per `$100` on live Sunday `NVDA`) while low-OI perp venues report `$34M+` wash volume atop `$2K` open interest.

| Problem | FairMark Solution |
| --- | --- |
| **Multi-issuer fragmentation** | Ranks every Solana SPL mint against an OI-weighted trimmed-median **Global Consensus Mark** (69+ venues). |
| **Wash-volume & unit traps** | Strips fake-OI venues, recomputes basis from `(mark - index) / index`, and flags symbol collisions + `1g`/`1oz` mismatches. |
| **Jupiter blind spot** | Jupiter optimizes *inside* one mint; FairMark sits *above* Jupiter as a neutral pre-trade referee, then routes via Jupiter + Seed Vault. |
| **Browser-only RWA tables** | Phone-native Seeker OS utility: Home Widget, Share Sheet `$TICKER` resolver, live spread alerts, and 1-tap Share Proof. |

Deep competitive analysis: [FairMark vs Jupiter & Dec 2026 RWA Positioning](./docs/specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md).

---

## How Coingecko API Is Used

All CoinGecko Analyst Pro calls run behind `apps/api` (`https://fairmark.trade`) with SWR caching. **Zero API keys ship in the APK or repository.**

| CoinGecko Endpoint | Role in FairMark |
| --- | --- |
| `/rwas/markets`, `/rwas/list` | Tokenized stocks/ETFs/commodities catalog (1,909 assets) + Share Sheet `$TICKER` resolver |
| `/rwas/{id}` (`tokens`, `tokenized`, `perps`) | Issuer & Solana SPL mint census + colliding-symbol detection (`apps/api/src/lib/coingecko.ts`) |
| `/derivatives?rwa_ids={id}` | 69+ venue OI-weighted Global Consensus Mark + Fake-OI trap exclusion |
| `/rwas/{id}/market_chart`, `/coins/markets` | 7-day trend curves + fallback per-mint spot pricing |
| `/onchain/.../solana/token_price`, `pools`, `info`, `wallets/{addr}/balances`, `pnl` | Per-mint DEX depth, GeckoTerminal `gt_score`, freeze/mint authority flags, holder counts, and wallet PnL |

---

## How Solana Mobile Is Used

- **Seeker Connect & Seed Vault MWA:** Scaffolded with `npx solana-mobile@latest create mobile --template expo-kit-minimal` (`@solana-mobile/seeker-connect-react-native`, `@solana/kit`, `@solana-program/memo`) — 100% native Android, zero WebView/PWA wrapping.
- **V0 Jupiter Swaps & On-Chain Memo Proofs:** Signs compact Version 0 swaps via Seed Vault (protected by an Overpay Guardrail) plus Devnet/Mainnet Solana Memo Consensus Proofs for zero-cost Fake Wallet / judge verification.
- **Seeker Identity & `SKR` Stack:** Live `.skr` resolution (`@solana-mobile/skr-domain` with `getSkrDomains` fallback), Token-2022 **SGT** verification, classic SPL liquid `SKR`, and Anchor PDA decoding for staked + unstaking `SKR` (`SKRskrmtL83pcL4YqLWt6iPefDqwXQWHSw9S9vz94BZ`).
- **Native Android OS Triggers (`apps/mobile/plugins/with-fairmark-android.js`):** `FairMarkWidgetProvider.kt` home-screen widget, `ACTION_SEND` / `ACTION_PROCESS_TEXT` Share Sheet resolver, live spread alerts, 1-tap `Share Proof`, and single native Android 12+ CoinGecko splash.
- **Solana dApp Store Live:** `v1.0.1` is approved and installable on Seeker — production RSA-2048 signed `42.6 MB` `arm64-v8a` APK (`versionCode=2`), verified asset kit in [`publishing/`](./publishing/README.md), and Mainnet Release NFT [`Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3`](https://solscan.io/token/Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3).

---

## Screenshots (Physical Solana Seeker)

| Home Cockpit | NVDA Consensus & Mint Ranking | Jupiter Execution Sheet | Fake-OI Traps Excluded | Markets Catalog |
| :---: | :---: | :---: | :---: | :---: |
| ![Home Cockpit](./publishing/assets/screenshots/01-home.png) | ![NVDA Consensus](./publishing/assets/screenshots/02-consensus.png) | ![Jupiter Execution](./publishing/assets/screenshots/03-execution.png) | ![Fake-OI Traps](./publishing/assets/screenshots/04-traps.png) | ![Markets Catalog](./publishing/assets/screenshots/05-markets.png) |

---

## Setup and Local Run

The release APK defaults to `https://fairmark.trade` (zero local setup required for judges; switch to Devnet under **Seeker -> Network & Advanced** to stamp free Memo proofs via Seed Vault or Fake Wallet).

### 1. Self-Host Proxy (`apps/api`)

```bash
cd apps/api && cp .env.example .env   # add COINGECKO_API_KEY (Analyst plan)
npm ci && npm run lint && npm run typecheck && npm test && npm run build && npm run dev
```

Or with Docker:

```bash
docker build -t fairmark-api ./apps/api
docker run --rm -p 8789:8789 --env-file ./apps/api/.env fairmark-api
```

### 2. Build Native Android App (`apps/mobile`)

Requires Node.js 22+, Java 17, and Android SDK (`npx solana-mobile@latest doctor`). See [`.env.example`](./.env.example) for all variables.

```bash
cd apps/mobile && cp .env.example .env
npm install && npm test && npm run android
```

Release APK build (auto-loads `~/.keys/fairmark/keystore.properties` or falls back to debug signing):

```bash
cd apps/mobile && npx expo prebuild -p android && cd android && ./gradlew assembleRelease
```

### 3. Public Domain (`fairmark.trade`)

Production runs on the Maikers `mkr` host as a Docker Compose project published through Cloudflare Tunnel. Hostnames, ingress changes, redeploy, and rollback: [`infra/mkr`](./infra/mkr/README.md).

---

## Documentation & Legal

- [Documentation Index](./docs/index.md) — specs, PlantUML architecture diagrams, and delivery stories
- [RWA Reconciliation Spec](./docs/specs/01a246a3947973bd-fairmark-rwa-reconciliation.md) · [FairMark vs Jupiter Positioning](./docs/specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md)
- [MVP Delivery Story](./docs/stories/01a246a3948c78b9-seeker-mvp-delivery.md) · [Production Hardening & Quota Guard](./docs/stories/01a24d3159c27426-production-hardening-and-quota-guard.md) · [dApp Store Permissions Postmortem](./docs/stories/01a2528e131a71b8-dapp-store-permissions-rejection.md) · [fairmark.trade Cutover](./docs/stories/01a2529e74af71f4-fairmark-trade-domain-cutover.md)
- [Solana dApp Store Publishing Kit](./publishing/README.md) · [Brand Kit](./design/brand/logo/brand-rationale.md)
- [Privacy Policy](./PRIVACY.md) (`https://fairmark.trade/privacy`) · [Terms of Use](./TERMS.md) (`https://fairmark.trade/terms`) · [License (All Rights Reserved)](./LICENSE)
