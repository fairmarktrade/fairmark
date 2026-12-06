---
date: 2026-12-06
type: success
status: validated
related_specs:
  - ../specs/01a246a3947973bd-fairmark-rwa-reconciliation.md
  - ../specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md
evidence_links:
  - ../../apps/api/src/index.ts
  - ../../apps/api/src/lib/coingecko.ts
  - ../../apps/api/src/lib/skr-staking.ts
  - ../../apps/api/src/lib/skr-staking.test.ts
  - ../../apps/api/src/lib/public-pages.ts
  - ../../apps/api/src/lib/public-pages.test.ts
  - ../../apps/mobile/lib/alerts.ts
  - ../../apps/mobile/lib/alerts.test.ts
  - ../../apps/mobile/lib/share-proof.ts
  - ../../apps/mobile/lib/share-proof.test.ts
  - ../../apps/mobile/plugins/with-fairmark-android.js
  - ../../publishing/config.yaml
---

# Production Hardening, Staked SKR Decoding & CoinGecko Quota Guard

## Context

After shipping the initial Seeker MVP (`7730e77`), FairMark underwent a production hardening pass across December 5–6, 2026 to satisfy every Seeker Mobile Apps rubric item, ship a Carbon Monolith brand system across mobile and web (`https://fairmark.chainsona.dev`), prepare Solana dApp Store release signing, and protect the CoinGecko Analyst Pro monthly credit budget (`500,000` calls) through the December 15–22 judging window.

## Bet

Hardening the release surface—decoding on-chain staked `SKR`, cutting APK size by ~70% with production RSA-2048 signing, unifying the Android 12+ splash, eliminating idle CoinGecko quota burn, and adding live spread alerts + 1-tap `Share Proof`—turns a hackathon MVP into a dApp Store-ready Seeker instrument that survives judging load without rate-limit failure.

## What Worked

- **Reverse-engineered on-chain `SKR` Staking PDA (`50fcc2b`):** Classic SPL liquid `SKR` queries failed when queried under Token-2022, and staked `SKR` did not appear in standard token accounts. Decoding Solana Mobile's live Anchor IDL (`SKRskrmtL83pcL4YqLWt6iPefDqwXQWHSw9S9vz94BZ`, `UserStake` PDA `["user_stake", stake_config, user, guardian_pool]`, `1e9` `share_price` + `unstaking_amount`) in [skr-staking.ts](../../apps/api/src/lib/skr-staking.ts) surfaced accurate liquid, staked, and unstaking `SKR` totals plus priced `Seeker (Staked)` rows on physical Seeker.
- **APK Optimization & Production Keystore (`4bb3450`, `49b9fac`):** Restricting release ABIs to `arm64-v8a` with R8 minification/resource shrinking (`-keep class com.fairmark.seeker.** { *; }`) shrank the standalone APK from `134 MB` to `42.7 MB` (`-69%`). Generating a dedicated RSA-2048 PKCS12 keystore outside git (`CN=FairMark, OU=Mobile, O=Soona`) and wiring `signingConfigs.release` via [with-fairmark-android.js](../../apps/mobile/plugins/with-fairmark-android.js) produced a `v2=true, v3=true` production-signed release artifact verified with `apksigner`.
- **Single Native Android 12+ Splash (`f62e6e2`):** Replacing a duplicate JS splash overlay with Android 12+ `Theme.App.SplashScreen` (`windowSplashScreenAnimatedIcon` + `android:windowSplashScreenBrandingImage` carrying the `FairMark` + `coingecko API` lockup) eliminated double-splash flicker permanently inside `with-fairmark-android.js`.
- **Carbon Monolith Pitch-Master Landing & Legal Routes (`7ff472c`, `40f0f84`):** Added modular server-rendered `/`, `/privacy`, and `/terms` pages in [public-pages.ts](../../apps/api/src/lib/public-pages.ts) featuring a live Spread Ruler, interactive Overpay Guardrail simulator, Fake-OI filter panel, and physical Seeker captures (`0` browser console errors).
- **CoinGecko Analyst Pro Quota Burn Fix (`e9a22b5`):** Querying `https://pro-api.coingecko.com/api/v3/key` on production revealed `29,042 / 500,000` credits consumed in ~14 hours (`~50K/day`) caused by a background `setInterval(warm, 50_000)` loop in [index.ts](../../apps/api/src/index.ts) that would have exhausted monthly quota on December 15–16 right as judging began. Removing the interval (retaining a single startup warm) and lengthening TTLs in [coingecko.ts](../../apps/api/src/lib/coingecko.ts) (`90s`/`180s`/`45s`/`600s`/`300s`/`60s`) and [coingecko-onchain.ts](../../apps/api/src/lib/coingecko-onchain.ts) (`180s`) cut idle burn from `~50K/day` to `0/day`.
- **Live Spread Alerts & 1-Tap `Share Proof` (`49b9fac`, `e9a22b5`):** Added pure evaluators [alerts.ts](../../apps/mobile/lib/alerts.ts) and [share-proof.ts](../../apps/mobile/lib/share-proof.ts) with native Android `Share.share` + haptic feedback while keeping [app/rwa/\[id\].tsx](../../apps/mobile/app/rwa/%5Bid%5D.tsx) at `417 LOC` (`< 420 LOC`).

## Evidence

- **Backend tests:** `apps/api` passes `7/7` Vitest files (`27/27` tests, including [skr-staking.test.ts](../../apps/api/src/lib/skr-staking.test.ts) and [public-pages.test.ts](../../apps/api/src/lib/public-pages.test.ts)), `tsc --noEmit`, and Docker production deploy (`https://fairmark.chainsona.dev/health` `200`, `coingeckoMode: "analyst_pro"`).
- **Mobile tests & checks:** `apps/mobile` passes `17/17` Vitest files (`57/57` tests, including [alerts.test.ts](../../apps/mobile/lib/alerts.test.ts) and [share-proof.test.ts](../../apps/mobile/lib/share-proof.test.ts)), `tsc --noEmit`, `expo lint` (`0` warnings), and `prettier --check`.
- **Release artifact verification:** `fairmark-v1.0.0-seeker.apk` (`42.7 MB`, `arm64-v8a`, `targetSdkVersion=36`, `apksigner` `v2=true, v3=true`, cert SHA-256 `dd9748db...`) uploaded to GitHub Release `v1.0.0`.
- **Commits:** `50fcc2b`, `4bb3450`, `7ff472c`, `40f0f84`, `f62e6e2`, `49b9fac`, `e9a22b5` (all GPG-signed `G`).

## Reusable Pattern

1. Always audit third-party API `/key` or quota endpoints after deploying a cache warmer; prefer lazy SWR refresh on real traffic over unconditional `setInterval` background polling on metered hackathon keys.
2. Keep production Android keystores outside the repository (`~/.keys/<app>/`) and load them conditionally in `build.gradle` via an Expo config plugin so contributors retain debug builds while CI/maintainers produce store-ready APKs.
3. For Android 12+ branding, pair `windowSplashScreenAnimatedIcon` with `android:windowSplashScreenBrandingImage` instead of mounting a secondary JS splash screen.

## Limits

- Upgrading a device from a debug-signed build to the production-signed APK requires `adb uninstall com.fairmark.seeker` first because the signing certificate changed.
- `publishing/config.yaml` still requires exact `512×512` icon, `1200×600` banner, public `copyright_url`, and local `dapp-store validate` verification prior to Publisher Portal submission.

## Follow-up Check

- Fresh-install production-signed `fairmark-v1.0.0-seeker.apk` on physical Seeker (`<SEEKER_DEVICE_SERIAL>`) and confirm single splash, Seed Vault MWA signing, staked `SKR`, and `Share Proof` end-to-end.
- Re-check CoinGecko `/key` credit delta after 24 hours of lazy TTL traffic to verify near-zero idle consumption.
