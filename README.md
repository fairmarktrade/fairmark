# FairMark - Pre-Trade Execution Terminal for Tokenized Stocks on Solana Seeker

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white)](https://expo.dev)
[![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)](https://reactnative.dev)
[![Solana Kit](https://img.shields.io/badge/Solana_Kit-Seeker_Connect-9945FF?logo=solana&logoColor=white)](https://docs.solanamobile.com)
[![Hono API](https://img.shields.io/badge/Proxy-Hono_TypeScript-E36002?logo=hono&logoColor=white)](https://hono.dev)
[![CoinGecko API](https://img.shields.io/badge/Data-CoinGecko_API-8DC63F?logo=coingecko&logoColor=white)](https://www.coingecko.com/en/api)

> **Find the real, cheapest, deepest Solana mint across 34 RWA issuers and 70+ global derivative venues. Swap in one tap via Seeker Seed Vault.**

- **Installable Seeker APK (`v1.0.0`, `42.7 MB`, `arm64-v8a`, production-signed):** [Download `fairmark-v1.0.0-seeker.apk` (GitHub Release)](https://github.com/chainsona/fairmark/releases/tag/v1.0.0)
- **Solana dApp Store Release NFT (Mainnet `v1.0.0` submitted):** [`3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7`](https://solscan.io/token/3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7)
- **Live Hosted Proxy & Web Spread Terminal:** [https://fairmark.chainsona.dev](https://fairmark.chainsona.dev) ([`/health`](https://fairmark.chainsona.dev/health) · [Privacy Policy](https://fairmark.chainsona.dev/privacy) · [Terms of Use](https://fairmark.chainsona.dev/terms))

Built for **Long Tail: Seeker Mobile Apps with Coingecko Data** (Solana Mobile x CoinGecko API x Superteam Earn).

*Data by Coingecko API* -- attributed on every data-bearing screen and the native Android home-screen widget. All consensus marks, mint rankings, savings figures, and risk/trap labels are computed by FairMark (not CoinGecko fields) and explicitly disclosed in-app.

Architecture specs, PlantUML diagrams, and delivery learning stories live in [docs/index.md](./docs/index.md).

---

## Why FairMark Exists

"NVIDIA" on Solana is not one token. On CoinGecko's live RWA registry, NVIDIA spans **14 global tokens across issuers** -- only **4 live on Solana** (`NVDAON`, `NVDAX`, Backpack `NVDA`, Securitize `NVDA`) -- with **4 separate issuers printing the identical symbol `nvda`**. During off-hours and weekend gaps (and across Nasdaq/NYSE's 23/5 trading rollout), simultaneous quotes diverge by **over 4%** across 70+ venues, thin Solana mints can trade **+393 bps above global consensus**, and low-OI venues advertise millions in 24h volume atop $500 of actual open interest.

FairMark turns that cross-venue microstructure signal into a **phone-native Seeker utility**:

1. **Android Home-Screen Widget (`FairMarkWidgetProvider`):** Pins live Global Consensus vs Best Solana Mint bps directly on the Seeker home screen.
2. **Android Share Sheet (`ACTION_SEND`) and Text Selection (`ACTION_PROCESS_TEXT`):** Share any X post, Telegram call, or highlight `$NVDA` anywhere on Android to launch `fairmark://resolve` and rank every Solana mint immediately.
3. **Clipboard Auto-Detect and Haptics:** Copies `$NVDA` or a base58 Solana mint address for one-tap lookup with tactile feedback.
4. **One-Tap Seed Vault Execution and On-Chain Consensus Proof:** Swaps into the verified cheapest liquid Solana mint via Jupiter on Mainnet, or stamps an immutable FairMark Consensus Proof via Solana Memo on Mainnet or Devnet (verifiable out of the box with Seeker Seed Vault and Devnet Fake Wallet).

### FairMark vs Jupiter (Pre-Trade Referee Above Execution)

FairMark and Jupiter are complementary layers, not competing swap routers. Jupiter optimizes execution *inside* a single chosen SPL mint—and ~60% of its tokenized-stock volume occurs after Wall Street closes, when issuer RFQs shut off and thin pools can diverge up to `+2,755 bps` (`$27.50` saved per `$100` on live Sunday `NVDA`). FairMark sits above Jupiter as the unconflicted Seeker pre-trade referee: it strips fake-OI wash venues across 69+ CoinGecko markets, ranks every competing Solana issuer mint (`xStocks`, `Ondo`, `Backpack`/`Sunrise`, `PreStocks`), blocks overpriced or colliding mints, and then executes verified swaps through Jupiter + Seed Vault with an on-chain Memo Consensus Proof. See full X-verified analysis in [FairMark vs Jupiter & Dec 2026 RWA Positioning](./docs/specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md).

### Why This Is Not a Starter Recipe Reskin

Unlike the `rwa-analytics` starter recipe (which renders a static issuer table in a browser), FairMark computes an **OI-weighted trimmed-median Global Consensus Mark** across 70+ derivative venues, **recomputes basis directly from `(mark - index) / index`** (avoiding raw venue funding/basis scale mismatches), **automatically excludes fake-OI traps**, **flags colliding ticker symbols**, ranks Solana mints by **net slippage-adjusted edge**, and executes **native Android Share Sheet -> Home Widget -> Seeker Connect Seed Vault swaps and on-chain proofs**.

---

## How Coingecko API Is Used

All CoinGecko calls run exclusively through `apps/api` (Hono proxy backend with TTL + stale-while-revalidate caching). **Zero CoinGecko API keys ship inside the Android APK or repository.**

- `GET /rwas/markets` -- Live catalog of tokenized stocks, ETFs, and commodities (`apps/api/src/lib/coingecko.ts`).
- `GET /rwas/list` -- Full 1,909-asset catalog backing Android Share Sheet and clipboard `$TICKER` resolution.
- `GET /rwas/{id}?tokens=true&tokenized_market_data=true&perps_market_data=true` -- Single-call issuer and Solana SPL mint census per underlying, powering colliding-symbol detection.
- `GET /derivatives?rwa_ids={id}&contract_type=perpetual&order=open_interest_desc` -- Multi-venue perpetual mark, index, OI, and 24h volume used to compute FairMark's Global Consensus Mark and detect fake-OI traps.
- `GET /rwas/{id}/market_chart` -- 7-day price sparkline per tokenized asset.
- `GET /coins/markets?ids=...` + `/onchain/simple/networks/solana/token_price/{addresses}` and `/onchain/networks/solana/tokens/{address}/pools` (Demo & Analyst+) -- Distinct per-mint Solana prices, DEX pool reserves, and liquidity depth for slippage-adjusted ranking.
- `GET /onchain/networks/solana/tokens/{address}/info` (Demo & Analyst+) -- Solana onchain token security signals (`gt_score`, `mint_authority`, `freeze_authority`, `holders.count`) surfaced directly on each `MintCard` and inside `TradeSheet` pre-trade guardrails.
- `GET /onchain/wallets/{address}/balances?networks=solana` + `GET /onchain/wallets/{address}/pnl?networks=solana` (Analyst+) + `GET /onchain/networks/solana/tokens/multi/{addresses}` (Demo & Analyst+) -- Connected Seeker wallet holdings, realized/unrealized PnL per Solana token (masked in Privacy Mode), and batch token logos (normalizing native SOL `11111111111111111111111111111111` to wrapped SOL).

---

## How Solana Mobile Is Used

- **Solana SPL RWA Mint Reconciliation & Jupiter V0 Swaps:** Ranks multiple competing SPL mints per underlying RWA (`NVDAON`, `NVDAX`, Backpack `NVDA`, Securitize `NVDA`), guards against thin/overpriced mints (`> 100 bps`), and executes 1-tap Version 0 swaps through Jupiter (`/api/swap/quote` + `/api/swap/build`) signed natively via Seed Vault.
- **Solana Kit (`@solana/kit`) and Memo Program (`@solana-program/memo`):** Builds compact Version 0 transactions for both Mainnet Jupiter swaps (`sendBase64Transaction`) and Devnet/Mainnet on-chain FairMark Consensus Proof attestations (`sendTransactions`).
- **Solana Mobile Seeker Connect (`@solana-mobile/seeker-connect-react-native`):** Scaffolded from `npx solana-mobile@latest create mobile --template expo-kit-minimal` with official `SeekerConnectButton` + local-WebSocket MWA sessions directly into Seeker Seed Vault (and Fake Wallet support on emulators).
- **`.skr` Domain, SGT Hardware Pass, and Liquid + Staked `SKR`:** Server-side resolution via `@solana-mobile/skr-domain`, Token-2022 SGT mint-authority verification, classic SPL liquid `SKR` lookup, and Anchor PDA decoding of Solana Mobile's SKR Staking program (`SKRskrmtL83pcL4YqLWt6iPefDqwXQWHSw9S9vz94BZ`) displaying hardware-verified Seeker status, staked + unstaking `SKR` totals, and priced `Seeker (Staked)` portfolio value (`/api/identity/:address`, `/api/wallet/:address/rwas`).
- **Native Android OS Integrations & dApp Store Readiness (`apps/mobile/plugins/with-fairmark-android.js`):**
  - `FairMarkWidgetProvider.kt` -- Native Android home-screen widget.
  - `ACTION_SEND` and `ACTION_PROCESS_TEXT` intent filters forwarding shared text or raw SPL mints to `fairmark://resolve`.
  - Live armed Spread Alerts with tactile haptic + toast notification triggers when a `#1` mint drops within threshold, plus 1-tap native Android `Share Proof` (`Share.share`) with live spread, savings, and CoinGecko attribution.
  - Single native Android 12+ splash screen (`windowSplashScreenAnimatedIcon` + `windowSplashScreenBrandingImage` with `coingecko API` lockup).
  - Submitted to the Solana Mobile dApp Store (`v1.0.0` production release-signed `arm64-v8a` R8 APK, live `/privacy` & `/terms`, [`publishing/config.yaml`](./publishing/config.yaml), on-chain Release NFT [`3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7`](https://solscan.io/token/3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7)).

---

## Setup and Local Run

### Prerequisites

- Node.js 22+
- Java 17 + Android SDK (`npx solana-mobile@latest doctor`)
- A Solana Seeker, Android device, or Android emulator with Fake Wallet

### Hosted Proxy (Zero Local Setup Required)

The standalone release APK defaults to our hosted FairMark CoinGecko proxy at `https://fairmark.chainsona.dev` (non-root Node 22 container behind Cloudflare Edge TLS; health check at `https://fairmark.chainsona.dev/health`). You can also override the API URL in-app under the **Seeker** tab or self-host `apps/api/Dockerfile`.

### 1. Self-Host the CoinGecko Proxy Backend (`apps/api`)

See the root [`.env.example`](./.env.example) (or per-app templates `apps/api/.env.example` and `apps/mobile/.env.example`) for all supported environment variables.

```bash
cd apps/api
cp .env.example .env
# Add your COINGECKO_API_KEY (Analyst plan) to apps/api/.env
npm install
npm test
npm run build
npm run dev
```

Or run via Docker:

```bash
docker build -t fairmark-api ./apps/api
docker run --rm -p 8789:8789 --env-file ./apps/api/.env fairmark-api
```

### 2. Optional Local Proxy Tunnel (USB Dev Only)

```bash
adb reverse tcp:8789 tcp:8789
```

### 3. Build and Install Native Android App (`apps/mobile`)

```bash
cd apps/mobile
cp .env.example .env
npm install
npm test
npm run android
```

### Installable APK

Download the production-signed `arm64-v8a` Solana Seeker APK directly from GitHub Releases:

- **Latest Release (`v1.0.0`):** [https://github.com/chainsona/fairmark/releases/tag/v1.0.0](https://github.com/chainsona/fairmark/releases/tag/v1.0.0) (`fairmark-v1.0.0-seeker.apk`)

Or build locally (automatically loads a release keystore from `FAIRMARK_KEYSTORE_PROPS` or `~/.keys/fairmark/keystore.properties` when present, falling back to debug signing for local contributors):

```bash
cd apps/mobile
npx expo prebuild -p android
cd android
./gradlew assembleRelease
```

---

## Documentation

- [Documentation Index](./docs/index.md)
- [RWA Reconciliation Architecture Spec](./docs/specs/01a246a3947973bd-fairmark-rwa-reconciliation.md)
- [FairMark vs Jupiter & Dec 2026 RWA Positioning](./docs/specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md)
- [Seeker MVP Delivery Story](./docs/stories/01a246a3948c78b9-seeker-mvp-delivery.md)
- [Production Hardening & Quota Guard Story](./docs/stories/01a24d3159c27426-production-hardening-and-quota-guard.md)
- [Brand Kit & Vector Logo System](./design/brand/logo/brand-rationale.md) ([3x3 Studio Board](./design/brand/01-brandkit-master.png) | [Interactive SVG Preview](./design/brand/logo/brand-preview.html))
- [App Launch Kit & Human Runbook](./launch-kit/HUMAN-RUNBOOK.md) ([Hackathon Calendar](./launch-kit/01-hackathon-calendar-dec6-15.md) | [Post-Hackathon Engine](./launch-kit/02-post-hackathon-growth-engine.md) | [Promo Video 1080p](./launch-kit/video/fairmark-promo-v2-1080p.mp4) | [Vertical 9:16](./launch-kit/video/fairmark-promo-vertical-9x16.mp4))
- [Privacy Policy](./PRIVACY.md) (`https://fairmark.chainsona.dev/privacy`) · [Terms of Use](./TERMS.md) (`https://fairmark.chainsona.dev/terms`) · [License (All Rights Reserved)](./LICENSE)

## Screenshots (Physical Solana Seeker)

Captured live on a physical Solana Seeker device (`com.fairmark.seeker`, Carbon Monolith standalone release APK):

| Home Cockpit | NVDA Consensus & Ranked Mints | TradeSheet Execution | Fake-OI Traps Excluded | Seeker Hardware Pass |
| :---: | :---: | :---: | :---: | :---: |
| ![FairMark Home Cockpit on Seeker](./docs/screenshots/seeker-home.png) | ![NVDA Consensus Spread Ruler and Ranked Mints](./docs/screenshots/seeker-nvda-consensus.png) | ![NVDAX Live Jupiter Execution Sheet](./docs/screenshots/seeker-nvda-execution.png) | ![Fake-OI Traps Excluded](./docs/screenshots/seeker-nvda-traps.png) | ![Solana Seeker Hardware Pass](./docs/screenshots/seeker-pass.png) |

*(Record and link a <=3-minute physical Seeker walkthrough video showing Seed Vault signing and Home-Screen Widget before final Superteam submission.)*
