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
| **Production Release APK** | [`../fairmark-v1.0.0-seeker.apk`](../fairmark-v1.0.0-seeker.apk) | `42.7 MB`, `arm64-v8a`, `targetSdk=36`, RSA-2048 signed (`v2+v3`, `CN=FairMark, O=Soona`) | Ready |

## Portal Metadata (Copy-Paste Ready)

- **Publisher Name:** `Soona`
- **Publisher Website:** `https://fairmark.chainsona.dev`
- **Publisher Email:** `code@chainsona.dev`
- **App Name:** `FairMark`
- **Android Package:** `com.fairmark.seeker`
- **On-Chain Release NFT (`v1.0.0`):** [`3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7`](https://solscan.io/token/3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7) (Mainnet submitted)
- **Website:** `https://fairmark.chainsona.dev`
- **Privacy Policy URL:** `https://fairmark.chainsona.dev/privacy` (`HTTP 200`)
- **Terms / License / Copyright URL:** `https://fairmark.chainsona.dev/terms` (`HTTP 200`)
- **Short Description (79 chars):**
  `Compare Solana tokenized stock mints vs 70+ global venues. Swap via Seed Vault.`
- **Long Description, What's New & Testing Instructions:** see [`config.yaml`](./config.yaml).

## Portal-Backed CLI Command (Subsequent Releases)

```bash
DAPP_STORE_API_KEY="<portal-api-key>" \
  npx @solana-mobile/dapp-store-cli \
  --apk-file ../fairmark-v1.0.0-seeker.apk \
  --whats-new "Initial v1.0.0 Solana Seeker release" \
  --keypair <dedicated-soona-publisher-keypair.json>
```
