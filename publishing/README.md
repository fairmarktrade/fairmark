# FairMark — Solana dApp Store Publishing Kit

Ready-to-upload assets and copy for the [Solana Mobile Publisher Portal](https://publish.solanamobile.com/).

## Verified Assets

| Slot | File | Spec | Status |
| --- | --- | --- | --- |
| **App Icon** | [`assets/icon-512.png`](./assets/icon-512.png) | `512×512` PNG, opaque (`hasAlpha: no`) | Ready |
| **Banner Graphic** | [`assets/banner-1200x600.png`](./assets/banner-1200x600.png) | `1200×600` PNG, opaque | Ready |
| **Feature Graphic (Editor's Choice)** | [`assets/feature-1200x1200.png`](./assets/feature-1200x1200.png) | `1200×1200` PNG, opaque | Ready |
| **Screenshot 1 (Home Cockpit)** | [`assets/screenshots/01-home.png`](./assets/screenshots/01-home.png) | `1200×2670` PNG, clean `9:41` bar | Ready |
| **Screenshot 2 (NVDA Consensus)** | [`assets/screenshots/02-consensus.png`](./assets/screenshots/02-consensus.png) | `1200×2670` PNG, clean `9:41` bar | Ready |
| **Screenshot 3 (Jupiter Trade Sheet)** | [`assets/screenshots/03-execution.png`](./assets/screenshots/03-execution.png) | `1200×2670` PNG, clean `9:41` bar | Ready |
| **Screenshot 4 (Fake-OI Traps)** | [`assets/screenshots/04-traps.png`](./assets/screenshots/04-traps.png) | `1200×2670` PNG, clean `9:41` bar | Ready |
| **Screenshot 5 (Markets Catalog)** | [`assets/screenshots/05-markets.png`](./assets/screenshots/05-markets.png) | `1200×2670` PNG, clean `9:41` bar | Ready |
| **Production Release APK** | [`../fairmark-v1.0.1-seeker.apk`](../fairmark-v1.0.1-seeker.apk) | `42.6 MB`, `versionCode=2`, `arm64-v8a`, `targetSdk=36`, RSA-2048 signed (`v2+v3`, `CN=FairMark, O=Soona`); permissions `INTERNET`, `VIBRATE`, `ACCESS_NETWORK_STATE` only | Ready |

## Portal Metadata (Copy-Paste Ready)

- **Publisher Name:** `Soona`
- **Publisher Website:** `https://fairmark.trade`
- **Publisher Email:** `code@chainsona.dev`
- **App Name:** `FairMark`
- **Android Package:** `com.fairmark.seeker`
- **On-Chain Release NFT (`v1.0.0`):** [`3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7`](https://solscan.io/token/3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7) (Mainnet submitted; rejected 2026-12-07 for unused storage permissions, fixed in `v1.0.1`, see [postmortem](../docs/stories/01a2528e131a71b8-dapp-store-permissions-rejection.md))
- **Website:** `https://fairmark.trade`
- **Privacy Policy URL:** `https://fairmark.trade/privacy` (`HTTP 200`)
- **Terms / License / Copyright URL:** `https://fairmark.trade/terms` (`HTTP 200`)
- **Short Description (79 chars):**
  `Compare Solana tokenized stock mints vs 70+ global venues. Swap via Seed Vault.`
- **Long Description, What's New & Testing Instructions:** see [`config.yaml`](./config.yaml).

## v1.0.1 Resubmission (Publisher Portal)

`v1.0.0` was rejected on 2026-12-07 for unused permissions ([postmortem](../docs/stories/01a2528e131a71b8-dapp-store-permissions-rejection.md)). Create a new submission with:

- **APK:** [`../fairmark-v1.0.1-seeker.apk`](../fairmark-v1.0.1-seeker.apk), `versionCode=2`, built from `d45f89c` (API `https://fairmark.trade`), SHA-256 `814bff09d8b75147fc5ff2d006b52fc7633922ea63678896ea87c15a09407a44`. The file is gitignored; rebuild it from that commit if it is missing.
- **What's New** (owner picks one; both reuse facts from [`config.yaml`](./config.yaml)). No store user had `v1.0.0`, so both frame `v1.0.1` as the first release.

  Option A (recommended):

  ```text
  First Solana Seeker release:
  • Global Consensus Mark from 70+ venues (Data by Coingecko API)
  • Fake open-interest trap filter and Overpay Guardrail
  • 1-tap Jupiter swaps signed in Seed Vault
  • Home-screen widget and Share Sheet mint resolver
  • SGT verification, .skr identity, liquid + staked SKR detection
  ```

  Option B (Option A plus a permissions line):

  ```text
  First Solana Seeker release:
  • Global Consensus Mark from 70+ venues (Data by Coingecko API)
  • Fake open-interest trap filter and Overpay Guardrail
  • 1-tap Jupiter swaps signed in Seed Vault
  • Home-screen widget and Share Sheet mint resolver
  • SGT verification, .skr identity, liquid + staked SKR detection
  • Fewer permissions: no storage access, HTTPS only
  ```

- **Reviewer note** (notes field, not What's New):

  ```text
  Removed READ/WRITE_EXTERNAL_STORAGE (unused template defaults) and disabled cleartext HTTP in release. Remaining: INTERNET (market data, swaps, RPC, widget), VIBRATE (haptic feedback), ACCESS_NETWORK_STATE (React Native connectivity checks).
  ```

- **After approval:** replace `release.address` in [`config.yaml`](./config.yaml) with the new `v1.0.1` Release NFT and update the root README store line.

## Portal-Backed CLI Command (Subsequent Releases)

```bash
DAPP_STORE_API_KEY="<portal-api-key>" \
  npx @solana-mobile/dapp-store-cli \
  --apk-file ../fairmark-v1.0.1-seeker.apk \
  --whats-new "Initial v1.0.1 Solana Seeker release" \
  --keypair <dedicated-soona-publisher-keypair.json>
```

## Release Permission Check (Before Every Submission)

Solana dApp Store review rejects permissions that no shipped feature needs. Build the release APK from a clean checkout of the committed tree, then list its permissions:

```bash
~/Library/Android/sdk/build-tools/37.0.0/aapt2 dump permissions ../fairmark-v1.0.1-seeker.apk
```

The output must match the justified set in the [permissions postmortem](../docs/stories/01a2528e131a71b8-dapp-store-permissions-rejection.md): `INTERNET`, `VIBRATE`, `ACCESS_NETWORK_STATE`, and the app-private `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. Block any other permission in `apps/mobile/app.json` (`android.blockedPermissions`) or document the feature that needs it. Release manifests must not set `usesCleartextTraffic`.
