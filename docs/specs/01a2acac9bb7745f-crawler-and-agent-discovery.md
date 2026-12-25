---
date: 2026-12-25
status: accepted
---

# Crawler and AI Agent Discovery Routes

## Problem

`fairmark.trade` lacked first-party `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and
`/SKILL.md` (`/skill.md`) routes. Search engines received no canonical XML sitemap,
while AI search bots and coding agents received `404` on standard discovery manifests.

## Goal

Serve clean, cacheable, read-only discovery routes directly from the FairMark Hono API
without touching wallet, swap, or quote execution paths:

- `GET /robots.txt` (`text/plain; charset=utf-8`): allows public indexing, explicitly
  allows `OAI-SearchBot` and `PerplexityBot`, disallows private/wallet/swap endpoints,
  and declares `Sitemap: https://fairmark.trade/sitemap.xml`.
- `GET /sitemap.xml` (`application/xml; charset=utf-8`): lists canonical public HTML and
  discovery URLs (`/`, `/seeker`, `/install`, `/developers`, `/status`, `/privacy`,
  `/terms`, `/openapi.json`, `/llms.txt`, `/SKILL.md`).
- `GET /llms.txt` (`text/plain; charset=utf-8`): factual knowledge map of FairMark's
  read-only RWA consensus marks, size-aware preflight, order check API (`POST /api/v1/check`),
  disclosed `10 bps` USDC web swap fee, and non-custodial limits.
- `GET /SKILL.md` and `GET /skill.md` (`text/markdown; charset=utf-8`): agent-ready
  instructions with YAML frontmatter covering pre-trade checks, mint pinning on sells,
  error handling, and non-custodial boundaries.

### Diagram: FairMark discovery routes

![FairMark discovery routes](./diagrams/01a2acac9bb7745f/discovery-routes.svg)

This diagram shows how search crawlers and AI agents fetch FairMark's four read-only
discovery documents from the Hono API. Read it before modifying crawler rules or adding
public pages.

- Main entities: **Search & AI Crawlers** request policy, sitemap, knowledge map, or workflow instructions from **FairMark API (`registerCrawlerRoutes`)**, which serves `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and `/SKILL.md` (`/skill.md`).
- Flow: 1. Crawler reads `/robots.txt` for bot policy and sitemap URL. 2. Search engines index canonical URLs from `/sitemap.xml`. 3. AI search engines and agents read `/llms.txt` and `/SKILL.md` for live API schemas and usage rules.
- Failure/edge paths: All four routes are static in-memory strings with no upstream RPC or CoinGecko dependency, so they continue answering `200` even if upstream market data is degraded.
- References: [crawler-routes.ts](../../apps/api/src/lib/crawler-routes.ts), [crawler-routes.test.ts](../../apps/api/src/lib/crawler-routes.test.ts), [index.ts](../../apps/api/src/index.ts).

## Acceptance Criteria

- [ ] `GET /robots.txt` returns `200` with `text/plain`, `OAI-SearchBot`, `PerplexityBot`, and `Sitemap: https://fairmark.trade/sitemap.xml`.
- [ ] `GET /sitemap.xml` returns `200` with `application/xml` and canonical `https://fairmark.trade` URLs.
- [ ] `GET /llms.txt` returns `200` with `text/plain`, endpoint list, `POST /api/v1/check`, and `10 bps` disclosure.
- [ ] `GET /SKILL.md` and `GET /skill.md` return identical `200` `text/markdown` content with YAML frontmatter and sell mint-pin guidance.
- [ ] `lint`, `typecheck`, `test`, `build`, and `scripts/generate-order-post.test.mjs` pass.

## Test Plan

Unit tests in `apps/api/src/lib/crawler-routes.test.ts` mount `registerCrawlerRoutes` on
a fresh Hono app and verify status codes, content types, cache headers, bot directives,
XML well-formedness, and required disclosures across all five paths.
