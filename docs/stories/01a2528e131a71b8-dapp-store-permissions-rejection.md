---
date: 2026-12-07
type: postmortem
status: draft
related_specs:
  - ../specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md
evidence_links:
  - ../../apps/mobile/app.json
  - ../../apps/mobile/plugins/with-fairmark-android.js
  - ../../apps/mobile/plugins/with-fairmark-android.test.ts
  - ../../publishing/README.md
  - ../../publishing/config.yaml
---

# Solana dApp Store Rejection: Unneeded Android Permissions (v1.0.0 → v1.0.1)

## Summary and Impact

Solana dApp Store Publisher Support rejected the FairMark `v1.0.0` submission (`com.fairmark.seeker`, `versionCode=1`) with the reason _"Permissions need attention: the app requests permissions that do not appear necessary for the described functionality."_ Store listing was blocked until a new submission with a corrected APK.

No users were affected: the app was never live in the store. Cost was one review cycle during the Dec 2026 hackathon window.

## Timeline (2026-12-07)

1. `v1.0.0` APK submitted through the [publisher portal](https://publish.solanamobile.com); Release NFT `3FqwbHkyQG7ch73VscgLhAe5HemwKTH2YbjnDdJ1VRW7` minted.
2. Rejection email received from Solana dApp Store Publisher Support citing the [Publisher Policy](https://docs.solanamobile.com/dapp-store/publisher-policy).
3. `aapt2 dump permissions` on the submitted APK found `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` (both `maxSdkVersion=32`) — Expo template defaults that FairMark never uses.
4. `67c670a` blocked both storage permissions in `app.json` and bumped to `1.0.1` / `versionCode=2`.
5. Release manifest was also found forcing `android:usesCleartextTraffic="true"`; `7db4de2` makes the config plugin leave cleartext HTTP to the debug manifests only, covered by a new plugin test.
6. `fairmark-v1.0.1-seeker.apk` rebuilt from a clean checkout and verified (see Evidence).

## Contributing Factors

- **Template defaults shipped unreviewed.** Expo prebuild writes `READ/WRITE_EXTERNAL_STORAGE` into the main manifest. The config only blocked `SYSTEM_ALERT_WINDOW`, so the storage pair reached the release APK.
- **No permission gate in the release checklist.** The `v1.0.0` release check verified size, ABI, `targetSdk`, and signing, but never listed the merged permissions against features.
- **Debug convenience leaked into release.** `with-fairmark-android.js` set `usesCleartextTraffic=true` on the main `<application>` for adb-reverse testing, although Expo's `src/debug` and `src/debugOptimized` manifests already enable it for debug builds.

## Resolution

| Permission in v1.0.1 | Source | Justification |
| --- | --- | --- |
| `INTERNET` | app | CoinGecko consensus proxy, Jupiter swap quotes, Solana RPC, home-screen widget refresh |
| `VIBRATE` | `expo-haptics` | Haptic feedback on taps, swaps, and alerts (`app/index.tsx`, `app/rwa/[id].tsx`, `components/markets-panel.tsx`) |
| `ACCESS_NETWORK_STATE` | React Native / AndroidX | Connectivity checks; normal install-time permission, no runtime prompt |
| `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | AndroidX core | App-private signature permission for non-exported dynamic receivers; not user-facing |

Removed: `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` (unused — Share Proof sends plain text through `Share.share`). Release builds no longer allow cleartext HTTP.

Reviewer note for the resubmission:

> Removed READ/WRITE_EXTERNAL_STORAGE (unused template defaults) and disabled cleartext HTTP in release. Remaining: INTERNET (market data, swaps, RPC, widget), VIBRATE (haptic feedback), ACCESS_NETWORK_STATE (React Native connectivity checks).

## Evidence

- `aapt2 dump permissions fairmark-v1.0.1-seeker.apk` lists only the four permissions in the table above.
- `aapt2 dump xmltree --file AndroidManifest.xml` on the release APK shows no `usesCleartextTraffic` attribute; the debug APK still has it set to `true`.
- `apksigner verify --print-certs` shows the same certificate SHA-256 (`a610e2e3…691856`) as `v1.0.0`, so the release key is unchanged.
- After the [fairmark.trade cutover](./01a2529e74af71f4-fairmark-trade-domain-cutover.md), the APK was rebuilt from `d45f89c`; the JS bundle and widget default to `https://fairmark.trade`.
- [`with-fairmark-android.test.ts`](../../apps/mobile/plugins/with-fairmark-android.test.ts) asserts the storage and overlay permissions stay blocked and the release `<application>` gets no cleartext flag.

## Corrective Actions

| Action | Owner | Status |
| --- | --- | --- |
| Block storage permissions in `app.json` | Soona | done (`67c670a`) |
| Keep cleartext HTTP debug-only, add plugin test | Soona | done (`7db4de2`) |
| Resubmit `v1.0.1` in the publisher portal with the reviewer note (copy, APK checksum, and What's New options in [`publishing/README.md`](../../publishing/README.md#v101-resubmission-publisher-portal)) | Soona | open |
| Add `aapt2 dump permissions` to the release checklist in [`publishing/README.md`](../../publishing/README.md) | Soona | done |

## Prevention Guidance

1. Before any store submission, run `aapt2 dump permissions <apk>` and justify each line against a shipped feature. Anything without a feature goes into `android.blockedPermissions`.
2. Treat Expo prebuild output as untrusted defaults: `android/` is gitignored, so only `app.json` and config plugins carry the fix.
3. Put debug-only manifest flags in `src/debug` / `src/debugOptimized`, never in the main manifest through a config plugin.
4. Build release APKs from a clean checkout of the committed tree so uncommitted work cannot reach the store.

## Follow-up Validation

- `v1.0.1` passes Solana dApp Store review with no permission finding.
- Every later release APK permission dump matches the table above, or the table is updated in the same change that adds a permission.
