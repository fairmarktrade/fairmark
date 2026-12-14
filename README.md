# FairMark — Pre-Trade Execution Intelligence for Tokenized Stocks on Solana Seeker

Compare tokenized stocks, ETFs and commodities across Solana issuers against 70+ global venues. Check an order against a reference mark, inspect liquidity depth and token permissions, and execute verified SPL swaps via Seeker Seed Vault or the companion web terminal.

[![Solana Seeker](https://img.shields.io/badge/Solana-Seeker_dApp_Store_v1.0.1-14F195?logo=solana&logoColor=black)](https://fairmark.trade/install)
[![Hono API](https://img.shields.io/badge/Proxy-Hono_TypeScript-E36002?logo=hono&logoColor=white)](https://hono.dev)
[![CoinGecko API](https://img.shields.io/badge/Data-CoinGecko_API-8DC63F?logo=coingecko&logoColor=white)](https://www.coingecko.com/en/api)

[Install on Seeker (dApp Store / v1.0.1 APK)](https://fairmark.trade/install) · [Watch Seeker Demo (YouTube)](https://youtu.be/pvWQ-ZTdhus) · [Open Web Terminal](https://fairmark.trade) · [API Playground](https://fairmark.trade/developers) · [Service Status](https://fairmark.trade/status)

## Long Tail: Seeker Mobile Apps with Coingecko Data

Entered in [Long Tail: Seeker Mobile Apps with Coingecko Data](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data) (one project, one track). FairMark ships a native Android Seeker app (approved live in the Solana dApp Store as `v1.0.1`, plus signed APK on [GitHub Releases](https://github.com/fairmarktrade/fairmark/releases/tag/v1.0.1)) backed by a hosted Hono proxy, web terminal and order API at [`fairmark.trade`](https://fairmark.trade). The companion web terminal and order API let anyone inspect spreads, test order depth and run quotes without a Seeker device.

### Check an order

By submitting a check after this notice, you agree to the [FairMark Terms of Use](https://fairmark.trade/terms). Review the [privacy policy](https://fairmark.trade/privacy) first. Use the documented API for individual simulations. Keep warnings and attribution with permitted displays.

```bash
curl -sS https://fairmark.trade/api/v1/check -H 'content-type: application/json' \
  -d '{"market":"nvidia","side":"buy","sizeUsd":1000,"feeBps":10,"limitBps":100}'
```

[OpenAPI 3.1](https://fairmark.trade/openapi.json) · [Model, limits and failure cases](./docs/specs/01a26e9dfd997049-trading-terminal.md) · [Verification](./docs/stories/01a26e9dfd9a7d98-trading-release.md)

Use a CoinGecko RWA ID. For a sell, pass the exact `mint` from the asset you hold. The size is the USD value of the token quantity at the reference mark. Positive costs are adverse. A negative cost is a modeled advantage against that mark. Missing estimates are null. Read `decision` and `reasons` even on HTTP 200. Estimates use balanced constant-product liquidity and a user-supplied fee. Check issuer terms, mint, actual route and network charges separately. Rate limit is 30 checks per minute per IP across web and API. No account or SDK required.

### Jupiter and wallet API

Use `POST /api/v1/trade` for an exact-input Jupiter route. Send a decimal **string** in USDC on buys and unscaled token units on sells. Choose the exact Solana mint. Omit the public wallet address for quotes only.

```bash
curl -sS https://fairmark.trade/api/v1/trade -H 'content-type: application/json' \
  -d '{"market":"nvidia","mint":"Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh","side":"buy","amount":"100","slippageBps":50,"limitBps":100}'
```

With a wallet, only a verified and simulated route can return unsigned mainnet bytes in `prepared.transaction`. Enforce expiry, minimum output and warnings. Review in the wallet before signing. Web swaps carry a 10 bps USDC platform fee. Rent and network fees are separate. See [Terms](https://fairmark.trade/terms) and [Privacy](https://fairmark.trade/privacy). The API never accepts keys or signed transactions.

`GET /api/wallet/{address}/rwas` returns filtered balances and available P&L. `POST /api/v1/history` accepts a wallet and optional signature. It scans up to ten signatures per page for attributable Jupiter USDC swaps. Pass the returned `nextBefore` as `before` to continue instead of specifying a single signature. Check `partial` before inferring absence. Trade and history share 24 requests per minute per IP.

### Wallet workflow

Open **Connect wallet** on [FairMark](https://fairmark.trade). Connect a Solana mainnet Wallet Standard wallet with v0 transaction support. Phantom, Solflare and Backpack also work through their dedicated browser providers. Enable the extension or open FairMark in a wallet browser, then choose **Refresh**. Portfolio and history require connection. Public quotes remain available before connecting. WalletConnect appears only with a configured Reown project ID. The portfolio shows visible allocation, filtered holdings and available realized and unrealized P&L. Disconnecting leaves local receipts intact. Clear them under Trading history.

The picker lists detected wallets with their icons. The optional install link is hidden by default. Set [`FAIRMARK_PROMO_WALLET`](./apps/api/.env.example) to `phantom`, `solflare`, `backpack` or `jupiter` to offer one missing wallet. Leave it unset or use `none` to hide the link. Verify the name and wallet prompt before approving. The bundled marks come from [Solana Icons 0.3.2](https://www.npmjs.com/package/solana-icons/v/0.3.2) under its [MIT license](apps/api/public/wallet-icons-LICENSE.txt).

Select **Get Jupiter quote** below the simulation. Check the mint and issuer. A buy spends an exact amount of USDC. A sell spends unscaled units of the selected token. The amount field starts empty for sells. The simulator’s assumed fee never changes the web swap fee. Compare the minimum with the reference, review warnings, then confirm eligibility and review the transaction in your wallet. Reject unexpected instructions. An expired quote requires a new request. A pending wallet-managed submission can still land. Verify the signature before retrying.

Activity shows recognizable Jupiter USDC swaps. Use **Load older activity** for earlier pages. The last 30 local receipts per wallet store submitted quotes for comparison. Missing data, RPC interruptions, transactions with ambiguous transfers and swaps through other programs can leave gaps.

## Try it in three minutes

1. Open [Nvidia](https://fairmark.trade/?market=nvidia) on a desktop or phone. Compare the tokenized chart with the derivatives mark. Inspect the venue list and excluded count.
2. Set a $1,000 order, input an assumed fee and open **Size test**. Raise the order to $250,000 to inspect liquidity constraints. Results depend on the current pools. A missing quote always has a reason.
3. Pin a specific issuer, inspect the full mint and pool, switch to **Sell** and verify the mint stays put. Bookmark the settings, then replay them from **Saved**. **Watch 60s** repeats a check while visible and flags decision changes in the tab.
4. Open **Try this order in API**, run the request and copy its cURL example. The order check is a simulation. Seeker retains its own wallet signing flow.

### Screenshots

Captured with live CoinGecko data across the native Solana Seeker app and companion web terminal. Values reflect the capture time.

| Seeker: NVDA Consensus & Mint Ranking | Seeker: Jupiter Trade Sheet & Guardrail |
| --- | --- |
| ![Seeker NVDA consensus](./docs/screenshots/seeker-nvda-consensus.png) | ![Seeker Jupiter trade sheet](./docs/screenshots/seeker-nvda-execution.png) |

| Web Terminal & Issuer Comparison | API Playground |
| --- | --- |
| ![Trading terminal and issuer comparison](./docs/screenshots/01a26e9dfd9a7d98/terminal.png) | ![API playground](./docs/screenshots/01a26e9dfd9a7d98/api.png) |

[Native Seeker app](https://fairmark.trade/seeker) · [Install v1.0.1](https://fairmark.trade/install) · [GitHub Releases](https://github.com/fairmarktrade/fairmark/releases/tag/v1.0.1)

### Business model

Individual checks are free. **Desk pilot** tests demand for shared cost limits and review history at a proposed $49 per desk per month. Desk billing is inactive. Completed web swaps pay a separate 0.10% USDC fee. See [unit economics and validation gates](./docs/01a26e9dfd9a7a8a-desk-economics.md).

## Terminal research

The [trading platform benchmark](./docs/01a26edde3f7706b-trading-platform-benchmark.md) documents measured data age, limitations in issuer comparisons and market hours, and proposed checks for streaming charts and route quotes. These proposals are separate from the deployed feature set.

## How Coingecko API Is Used

Data by [Coingecko API](https://www.coingecko.com/en/api) and [GeckoTerminal](https://www.geckoterminal.com/solana). Only the server uses the provider key. Order checks use a separate short-lived cache with in-flight deduplication and no expired fallback. Legacy mobile displays retain their existing fallback behavior.

| CoinGecko Endpoint | Role in FairMark |
| --- | --- |
| `/rwas/markets`, `/rwas/list` | Tokenized stocks/ETFs/commodities catalog + Share Sheet `$TICKER` resolver |
| `/rwas/{id}` (`tokens`, `tokenized`, `perps`) | Issuer & Solana SPL mint census + colliding-symbol detection (`apps/api/src/lib/coingecko.ts`) |
| `/derivatives?rwa_ids={id}` | Recent venue prints, low-open-interest filtering and square-root OI weighted median |
| `/rwas/{id}/market_chart`, `/coins/markets` | Tokenized price history and legacy mobile fallback pricing |
| `/onchain/.../solana/token_price`, `pools`, `info`, `wallets/{addr}/balances`, `pnl` | Per-mint DEX depth, GeckoTerminal `gt_score`, freeze/mint authority flags, holder counts, and wallet PnL |

---

## How Solana is used

The order check identifies actual SPL mint addresses from the RWA catalog. For up to six mints per request, including an explicit pin, it verifies the token side of each Solana pool, uses that pool's reserve and price, and flags shared symbols, unknown authority checks and active mint or freeze authorities. The web UI links to the pool and mint for independent verification. No wallet access is required.

### Seeker companion

- **Seeker Connect & Seed Vault MWA:** Scaffolded with `npx solana-mobile@latest create mobile --template expo-kit-minimal` (`@solana-mobile/seeker-connect-react-native`, `@solana/kit`, `@solana-program/memo`) — 100% native Android, zero WebView/PWA wrapping.
- **V0 Jupiter Swaps & On-Chain Memo Proofs:** Signs compact Version 0 swaps via Seed Vault (protected by an Overpay Guardrail) plus Devnet/Mainnet Solana Memo Consensus Proofs for zero-cost Fake Wallet / judge verification.
- **Seeker Identity & `SKR` Stack:** Live `.skr` resolution (`@solana-mobile/skr-domain` with `getSkrDomains` fallback), Token-2022 **SGT** verification, classic SPL liquid `SKR`, and Anchor PDA decoding for staked + unstaking `SKR` (`SKRskrmtL83pcL4YqLWt6iPefDqwXQWHSw9S9vz94BZ`).
- **Native Android OS Triggers (`apps/mobile/plugins/with-fairmark-android.js`):** `FairMarkWidgetProvider.kt` home-screen widget, `ACTION_SEND` / `ACTION_PROCESS_TEXT` Share Sheet resolver, live spread alerts, 1-tap `Share Proof`, and single native Android 12+ CoinGecko splash.
- **Solana dApp Store Live:** `v1.0.1` is approved and installable on Seeker — production RSA-2048 signed `42.6 MB` `arm64-v8a` APK (`versionCode=2`), verified asset kit in [`publishing/`](./publishing/README.md), and Mainnet Release NFT [`Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3`](https://solscan.io/token/Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3).

---

## Setup and local run

### 1. Web terminal and API

Use Node.js 22.13+ and a CoinGecko key with access to RWA and on-chain endpoints. Keep the key server-side. The [example environment](./apps/api/.env.example) contains no credentials.

```bash
cd apps/api
cp -n .env.example .env
# Set COINGECKO_API_KEY in .env and select the corresponding tier.
npm ci
npm run lint && npm run typecheck && npm test
npm run build && npm start
```

Open [localhost:8789](http://localhost:8789) or [the API playground](http://localhost:8789/developers). Use `npm run dev` for the server in watch mode. Restart after client changes to rebuild the browser bundle. `npm run storybook` previews isolated chart and risk states on port 6006. With Chrome installed, run `BASE_URL=http://127.0.0.1:8789 npm run smoke` in a second shell from `apps/api` to exercise live order checks, outage recovery and responsive footer placement. Unit tests use local fixtures.

From the repository root, run the same app with Docker.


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

### 3. Hosted Proxy (`fairmark.trade`)

The hosted proxy and web terminal run behind Cloudflare TLS at `https://fairmark.trade` (`/health`, `/status`, `/developers`, `/install`, `/privacy`, `/terms`) with all CoinGecko credentials kept strictly server-side.

---

## Documentation & Legal

- [Documentation Index](./docs/index.md) — specs, PlantUML architecture diagrams, and delivery stories
- [RWA Reconciliation Spec](./docs/specs/01a246a3947973bd-fairmark-rwa-reconciliation.md) · [FairMark vs Jupiter Positioning](./docs/specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md)
- [MVP Delivery Story](./docs/stories/01a246a3948c78b9-seeker-mvp-delivery.md) · [Production Hardening & Quota Guard](./docs/stories/01a24d3159c27426-production-hardening-and-quota-guard.md) · [dApp Store Permissions Postmortem](./docs/stories/01a2528e131a71b8-dapp-store-permissions-rejection.md) · [fairmark.trade Cutover](./docs/stories/01a2529e74af71f4-fairmark-trade-domain-cutover.md)
- [Solana dApp Store Publishing Kit](./publishing/README.md) · [Brand Kit](./design/brand/logo/brand-rationale.md)
- [Privacy Policy](./PRIVACY.md) (`https://fairmark.trade/privacy`) · [Terms of Use](./TERMS.md) (`https://fairmark.trade/terms`) · [License (All Rights Reserved)](./LICENSE)

### Maintaining the terms

The [terms source](./apps/api/src/lib/terms.ts) generates the public page and [downloadable copy](https://fairmark.trade/terms.md). For amendments, update the version and effective date and rebuild. From the repository root, synchronize the Markdown copy before testing.

```bash
npm --prefix apps/api run build
node --input-type=module -e 'import {renderTermsMarkdown} from "./apps/api/dist/lib/terms.js"; import {writeFileSync} from "node:fs"; writeFileSync("TERMS.md", renderTermsMarkdown())'
npm --prefix apps/api test
```

### Sharing a check

[Web and API campaign](launch-kit/web-api/README.md) · [25-second demo](launch-kit/social-assets/web-api/wide.mp4) · [Assets and alt text](launch-kit/social-assets/README.md)

Run `node scripts/generate-order-post.mjs` to print a dated X draft and a replay link for one simulated Nvidia buy. This sends a public check under the [terms](https://fairmark.trade/terms). It publishes nothing. Verify the decision, reasons, assumed fees and the exact mint before sharing. Inputs can predate the calculation. Check the generator offline with `node --test scripts/generate-order-post.test.mjs`.
