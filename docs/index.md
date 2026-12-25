---
date: 2026-12-25
---

# FairMark Documentation Index

AI-agent browsing map for FairMark specifications, competitive research, architecture diagrams, and delivery learning stories.

## Specs

| Document | Description |
| --- | --- |
| [Trading terminal and order API](./specs/01a26e9dfd997049-trading-terminal.md) | Covers wallet discovery, optional install links, the mainnet swap boundary, the buy and sell model, mint pinning, fee assumptions, failure handling and rollout. |
| [FairMark RWA Reconciliation Spec](./specs/01a246a3947973bd-fairmark-rwa-reconciliation.md) | Defines FairMark's Global Consensus Mark engine, fake-OI filtering, Solana SPL mint ranking, Android OS surfaces, API contract, and PlantUML architecture diagrams. |
| [Size-Aware Preflight Check](./specs/01a264045beb724f-preflight-size-aware-order-check.md) | Defines the ALLOW/WARN/BLOCK preflight, its depth and unit-mismatch thresholds, and the `?size`/`?mint` route contract. |
| [Crawler and AI Agent Discovery Routes](./specs/01a2acac9bb7745f-crawler-and-agent-discovery.md) | Defines first-party `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and `/SKILL.md` (`/skill.md`) discovery endpoints on `fairmark.trade`. |

## Stories

| Document | Type | Description |
| --- | --- | --- |
| [Trading release](./stories/01a26e9dfd9a7d98-trading-release.md) | success | Records pricing checks, browser tests and the footer layout regression across phone, tablet and desktop. |
| [Preflight Shipped](./stories/01a264045beb724f-preflight-shipped.md) | success | Records re-pricing mints at the trader's notional, the live NVDA result, and why the check stays inside the app instead of a resold data feed. |
| [Solana dApp Store Approval & v1.0.1 Live](./stories/01a25517e2b072f0-dapp-store-approval.md) | success | Records the `v1.0.1` approval and live listing, why the resubmission passed (three justified permissions, debug-only cleartext), the new `fairmark.trade/install` page, and the release path for future versions. |
| [Seeker MVP Delivery & Dispersion Verification](./stories/01a246a3948c78b9-seeker-mvp-delivery.md) | success | Captures live CoinGecko NVDA dispersion evidence, fake-OI trap detection, Seeker Connect architecture patterns, and production deployment follow-ups. |
| [Repository Moved to the fairmarktrade Org](./stories/01a257fe0d8171e0-github-org-transfer.md) | workflow | Records the GitHub transfer to `fairmarktrade/fairmark`, link updates, and redirect checks. |
| [Solana dApp Store Permissions Rejection](./stories/01a2528e131a71b8-dapp-store-permissions-rejection.md) | postmortem | Explains the v1.0.0 rejection for unused storage permissions, the justified v1.0.1 permission set, debug-only cleartext HTTP, and the pre-submission `aapt2` permission check. |
| [Production Hardening, Staked SKR & CoinGecko Quota Guard](./stories/01a24d3159c27426-production-hardening-and-quota-guard.md) | success | Records Anchor PDA staked SKR decoding, 42.7 MB arm64-v8a production signing, single native Android 12+ splash, CoinGecko idle quota burn elimination, and 1-tap Share Proof. |

## Other Docs

| Document | Description |
| --- | --- |
| [Trading platform benchmark](./01a26edde3f7706b-trading-platform-benchmark.md) | Compares charting choices, measured freshness, decision errors and evidence from trading platforms to prioritize terminal improvements. |
| [FairMark Terms of Use](../TERMS.md) | Defines permitted use, calculation and wallet risk, provider protections, business liability and complaints. Generated from the [terms source](../apps/api/src/lib/terms.ts). |
| [Privacy Policy](../PRIVACY.md) | Describes device storage, connected portfolios, public API requests, service providers and privacy contact. |
| [Repository README](../README.md) | Seeker app, public order API, screenshots, CoinGecko and Solana integration, local setup and APK builds. |
