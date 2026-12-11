---
date: 2026-12-08
type: success
status: published
related_specs:
  - ../specs/01a246a3947973bd-fairmark-rwa-reconciliation.md
  - ../specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md
evidence_links:
  - ./01a2528e131a71b8-dapp-store-permissions-rejection.md
  - ../../publishing/README.md
  - ../../publishing/config.yaml
  - ../../apps/api/src/lib/public-pages.ts
  - ../../apps/api/src/lib/public-pages.test.ts
  - ../../launch-kit/release-notes-v1.0.1.md
---

# Solana dApp Store Approval: FairMark v1.0.1 Is Live

## Summary and Impact

FairMark `v1.0.1` (`com.fairmark.seeker`, `versionCode=2`) was approved and is installable from the Solana dApp Store on Seeker. The listing is the app's first real distribution channel: no APK download, no sideloading warning, no file-manager trust prompt between a reader and the product.

Impact on the launch:

- **Distribution:** a store listing replaces the GitHub APK as the primary install path. The APK remains as the fallback for non-Seeker Android devices.
- **Credibility:** the announcement stops being "submitted, in review" and becomes "install it now", which is the strongest line available in the Superteam submission before the 2026-12-15 deadline.
- **Scope:** the approval required no product changes beyond the permission and cleartext fixes already shipped in `v1.0.1`. Nothing else was deferred for review.

## Timeline

| When | Event |
| --- | --- |
| 2026-12-07 | `v1.0.0` (`versionCode=1`) submitted; Release NFT `3Fqwb…VRW7`. |
| 2026-12-07 | Rejected for unrequested storage permissions ([postmortem](./01a2528e131a71b8-dapp-store-permissions-rejection.md)). |
| 2026-12-07 | `67c670a` blocks `READ/WRITE_EXTERNAL_STORAGE`, bumps to `1.0.1` / `versionCode=2`; `7db4de2` keeps cleartext HTTP debug-only. |
| 2026-12-08 | `v1.0.1` resubmitted; Release NFT `Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3`. |
| 2026-12-08 | **Approved and live.** Confirmed installable on Seeker by the owner. |
| 2026-12-08 | `fairmark.trade/install` added so the listing has a clickable public URL (the store only exposes a `solanadappstore://` deep link). |

## What Made the Resubmission Pass

1. **Exactly three permissions, all justified in the reviewer note:** `INTERNET` (market data, swaps, RPC, widget), `VIBRATE` (haptics), `ACCESS_NETWORK_STATE` (React Native connectivity checks). The two storage permissions were Expo template defaults that the app never used.
2. **No debug affordances in the release manifest.** `android:usesCleartextTraffic` was forced on for every build type; it is now debug-only, so the release APK is HTTPS-only.
3. **A short, specific reviewer note** describing what changed and why each remaining permission exists, rather than a restatement of the app's features.

## Resolution

- The live listing serves `fairmark-v1.0.1-seeker.apk`, SHA-256 `814bff09d8b75147fc5ff2d006b52fc7633922ea63678896ea87c15a09407a44`, built from `d45f89c` against the production proxy `https://fairmark.trade`.
- `https://fairmark.trade/install` renders two paths in one page: the dApp Store deep link `solanadappstore://details?id=com.fairmark.seeker` for Seeker owners, and the signed APK for everyone else. Landing-page CTAs now point at `/install` instead of a GitHub release tag, so the primary path is the store.
- Future releases go through the portal-backed CLI (`DAPP_STORE_API_KEY`) recorded in [`publishing/README.md`](../../publishing/README.md).

## Evidence

- Release NFT: [`Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3`](https://solscan.io/token/Hgx9rukw3kmAJTYnMTFm9VRwPss2cxUQwdDg6ZjK9MR3)
- Install page render and deep-link assertions: [`apps/api/src/lib/public-pages.test.ts`](../../apps/api/src/lib/public-pages.test.ts)
- Submitted binary, checksum, and permission set: [`publishing/README.md`](../../publishing/README.md)

## Follow-up Actions

- Publish the `v1.0.1` GitHub release so sideloaders stop downloading the `v1.0.0` build with the extra permissions (`launch-kit/release-notes-v1.0.1.md` is written and waiting).
- Move the launch announcement from Week 3 of the growth engine to Day 2 of the hackathon calendar; the `[HUMAN: DAPP_STORE_URL]` placeholder it was waiting on is resolved.
- Replace the one-off `v1.0.0` release URLs in older launch-kit posts with `fairmark.trade/install` as each is reposted.

## Prevention Guidance

The rejection cost one review cycle and no users, because the app had never been live. The transferable rule: **run `aapt2 dump permissions` against the exact APK you are about to submit**, and treat any permission the app does not read at runtime as a bug in the build config, not a harmless default. Both storage permissions came from a template and would never have surfaced in a device test.
