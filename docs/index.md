---
date: 2026-12-07
---

# FairMark Documentation Index

AI-agent browsing map for FairMark specifications, competitive research, architecture diagrams, and delivery learning stories.

## Specs

| Document | Description |
| --- | --- |
| [FairMark RWA Reconciliation Spec](./specs/01a246a3947973bd-fairmark-rwa-reconciliation.md) | Defines FairMark's Global Consensus Mark engine, fake-OI filtering, Solana SPL mint ranking, Android OS surfaces, API contract, and PlantUML architecture diagrams. |
| [FairMark vs Jupiter & Dec 2026 RWA Positioning](./specs/01a24d3159a07603-fairmark-vs-jupiter-positioning.md) | Live X-verified competitive analysis against Jupiter and Solana RWA rails, Long Tail 5-track EV math, Darwin red-team risks, and dApp Store readiness checklist. |

## Stories

| Document | Type | Description |
| --- | --- | --- |
| [Seeker MVP Delivery & Dispersion Verification](./stories/01a246a3948c78b9-seeker-mvp-delivery.md) | success | Captures live CoinGecko NVDA dispersion evidence, fake-OI trap detection, Seeker Connect architecture patterns, and production deployment follow-ups. |
| [fairmark.trade Domain Cutover](./stories/01a2529e74af71f4-fairmark-trade-domain-cutover.md) | workflow | Records the Cloudflare zone setup, the Worker bridge to the locally managed API tunnel, live endpoint checks, and the open origin-side follow-ups. |
| [Solana dApp Store Permissions Rejection](./stories/01a2528e131a71b8-dapp-store-permissions-rejection.md) | postmortem | Explains the v1.0.0 rejection for unused storage permissions, the justified v1.0.1 permission set, debug-only cleartext HTTP, and the pre-submission `aapt2` permission check. |
| [Production Hardening, Staked SKR & CoinGecko Quota Guard](./stories/01a24d3159c27426-production-hardening-and-quota-guard.md) | success | Records Anchor PDA staked SKR decoding, 42.7 MB arm64-v8a production signing, single native Android 12+ splash, CoinGecko idle quota burn elimination, and 1-tap Share Proof. |

## Other Docs

| Document | Description |
| --- | --- |
| [fairmark.trade Edge Proxy](../infra/cloudflare/fairmark-trade-proxy/README.md) | Cloudflare DNS, redirect, and Worker route setup for `fairmark.trade`, with deploy and verify commands. |
| [Repository README](../README.md) | Project overview, FairMark vs Jupiter positioning, CoinGecko API & Solana Mobile integration details, local setup, and APK build commands. |
