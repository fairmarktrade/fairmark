---
date: 2026-12-13
type: feature
status: implemented
---

# Solana trading terminal and order checks

A trader comparing issuers needs the same quantity, side and fee assumptions on every row. A desk selling an existing position must keep its exact Solana mint. The browser and versioned API use the same order check. Existing Seeker clients keep their routes and signing flow.

## Order check

![Market checks and failure paths](./diagrams/01a26e9dfd997049/order.svg)

Read this flow before changing [the order API](../../apps/api/src/lib/order-routes.ts) or [model](../../apps/api/src/lib/order.ts). The request supplies a market, USD value at the reference mark, side, assumed fee and maximum adverse cost. The API validates the order, limits demand and looks up the market in the cached CoinGecko catalog before fetching expensive details. CoinGecko derivatives supply a reference. Each Solana mint needs its own identified pool and matching price and depth. FairMark compares equal quantities and checks a size ladder. The public contract returns order-specific results. Charts and underlying observations stay in the display client. Missing or old inputs must never appear as an acceptable fill.

- `POST /api/v1/check` accepts strict JSON. `market` is a CoinGecko RWA ID, `side` is buy or sell, `sizeUsd` is $1–$10M, `feeBps` is 0–1,000 (default 0) and `limitBps` is 0–3,500 (default 100). A case-sensitive Solana mint pin is mandatory on sells. Unmatched pins never select a substitute.
- Reconcile recent (15 minutes) perpetual prints using the existing square-root open-interest weighted median and low-OI exclusions. Require at least two eligible prints. Block absent marks, stale fallback, unknown depth, unit gaps over 35%, and orders at or above 5% of pool TVL. Warn from 1%, on symbol collisions or authority risks. Block above the user's adverse-cost limit. Rank measurable, unblocked candidates first and retain blocked rows for inspection.
- For mark M and USD size S, compare q=S/M tokens. Given matched pool spot P and total two-sided TVL L, use balanced constant-product reserves L/(2P) and L/2. With d=+1 for buy and −1 for sell, x=2qP/L, f=feeBps/10,000, estimate total cash qP/(1−d·x) × (1+d·f). Adverse USD cost is d × (cash−S). Positive means worse than mark. Cap neither impact nor cost. Compare limits before display rounding. Fee is an assumed external charge on cash. Active liquidity, token ratios, transfer restrictions, concentrated liquidity, redemption, network fees and executable routes can differ. These estimates never sign orders.
- Browser at [fairmark.trade](https://fairmark.trade) needs searchable markets, saved watchlist, reference and time series, issuer and venue inspection, editable side, size, fee and cost limits, visible risk reasons, and a way to reproduce the decision through an API playground. Show data credits and age. Clear superseded checks immediately. A partial response, empty market or outage must be legible on a phone.
- [Track rules](https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data) require one track per project. The browser and API work is new on December 13. Preserve the prior Seeker release and handle any entry change separately. [CoinGecko licensing](https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses) informs the product boundary. Offer workflow software. Do not sell a feed.

## Acceptance and rollout

Exercise both directions with independently calculated amounts, risk boundaries, stale and missing evidence, pinned sells, route validation, provider failure, throttling and no raw data in v1. Check [order tests](../../apps/api/src/lib/order.test.ts) and existing API suite. Deploy the API first on [Hetzner](../../infra/mkr/README.md), verify legacy, healthy and invalid requests, then ship the browser and verify desktop and mobile against production. Roll back to the tagged previous image on regression.

## Terms and service disclosures

Publish English terms for the web terminal, API and Seeker from one versioned source. The [live terms](https://fairmark.trade/terms), the downloadable Markdown and the [repository copy](../../TERMS.md) must share every substantive clause. Show the effective date, publisher, verified contact, a short risk summary, section links, privacy and license links, and a print layout. Preserve the dApp Store URLs. Never infer a corporate entity, registration, address, governing jurisdiction or financial authorization from hosting, a domain or a publisher alias.

Place a conspicuous linked notice next to each manual check button. Explain scope before installation. Include the terms URL in OpenAPI and order response headers without changing JSON or requiring a wallet. Automatic previews, visiting a page, and API responses cannot prove acceptance. Do not collect extra user information, represent a click as a wallet signature or activate billing.

Cover authority, eligibility, commercial integration, acceptable use, third-party data obligations, model limitations, issuer rights, signing, settlement, changes, remedies, complaints and non-waivable protections. Check public claims and privacy disclosures against actual caching and client behavior. Exercise terms navigation at phone and desktop widths, verify the downloadable file byte for byte, and regression-test both successful and invalid API calls.

## Footer layout

Keep the footer at the lower edge of the visible screen when the content fits. On longer pages let it follow the last panel in normal document flow, clear of order controls, rows and legal text. The desktop market list scrolls within its column. A long list alone must never force the footer below a tall viewport. Match the terminal gutters, wrap links on narrow phones and allow for the bottom safe area. Use the same short and long page behavior for Seeker and its supporting pages.

Check loaded, empty and failed states in Chrome. At 1920 × 1600 and 1000 × 1500 verify the bottom edge without scrolling. At 320 × 740 and 1440 × 900 verify reachability, link bounds and separation from the final row after scrolling. Include a long venue list and a short status page. Test actual geometry in the [browser suite](../../apps/api/scripts/smoke.mjs).

## Operating limits

A check uses the first six Solana mints, moving any requested mint to the front before the cap. The first four receive security lookups. Missing checks warn. The full selector includes remaining mint addresses. The first pool returned for a mint must contain that exact address and a usable price and TVL. If all pools fail, a depth breach on a measured pool takes precedence over missing data. Trading provider calls are capped at 180 per rolling minute per process. Perpetual data caches for 45 seconds, pool data for 60 seconds, RWA detail for 180 seconds and charts and authority checks for ten minutes. Upstream timestamps and cache age can differ.

The [terminal](../../apps/api/src/web/main.ts) stores up to 100 watchlist identities and 20 order setups in local storage. Replay fetches a new result. Editing an order invalidates its check. Checks expire after two minutes by default. Optional Watch 60s pauses on hidden tabs, rechecks on return and signals decision changes in the page. No delivery after closing the tab. Browser screenshots and regression flows are generated with the [Chrome smoke script](../../apps/api/scripts/smoke.mjs).

The [Desk pilot](../01a26e9dfd9a7a8a-desk-economics.md) is a demand test. The browser computes customer break-even locally. Email is user initiated. FairMark does not collect a trade or subscription fee.

## Sharing the terminal

Serve a stable 1280 × 640 preview to link readers on the terminal and developer pages. Each URL must identify its own workflow before scripts run. Keep market-specific order parameters, user data and time-sensitive numbers out of the preview. Continue serving the Seeker image on its own pages.

Prepare a separate web campaign, preserving existing Seeker assets. Use dated production checks for numeric claims. Clearly distinguish simulated impact, warnings and refused estimates. Provide accessible captions, landscape, square and vertical media, unscheduled drafts and a repeatable, read-only order post generator. Never send or schedule posts in the build. Keep draft imports and outreach notes outside the public web server.

## Mainnet wallet and swap acceptance criteria

![Wallet review and simulation flow](./diagrams/01a26e9dfd997049/wallet.svg)

Use this flow when changing the boundary between scenario checks and live quotes. The web ticket keeps mark-based checks free. A separate exact-input ticket accepts USDC on buys or units of the selected Solana mint on sells. Verify mint membership, decimals, issuer, slippage, minimum and cost against the mark. An anonymous quote must never produce a signable payload. Show expired, blocked and unavailable states separately.

1. Require explicit wallet connection for the browser portfolio and history. No manual address entry or watch-only state. Discard old account data and approvals on changes. Show portfolio value, holdings, concentration and available P&L with missing coverage disclosed.
2. Build from a fresh [Jupiter route](https://developers.jup.ag/docs/swap/build) on the server. Disallow caller-supplied instructions. Apply a disclosed 10 bps platform fee on the USDC leg. Enforce the generated treasury destination, append an opaque attribution memo and require a successful unsigned simulation before returning bytes.
3. Review the exact spend, minimum, cost guard, network charges and mint warnings. Signing requires an explicit wallet action. Never submit automatically on a refresh or retry. Resolve submitted signatures against Solana and compare actual balance changes with quotes. Unknown confirmation must remain distinct from failure.
4. Test forged requests, precision, stale approvals, unsupported routes and failed simulation, account changes, cancelled signing, pending status and missing portfolio data. Use a test provider for signing. No funded trade is required for verification.

### Activity pages

Start with the ten latest signatures. An explicit request for older trades resumes before the last scanned signature, including pages with no recognized fills. Preserve previous results on a provider failure, flag partial coverage and stop when no cursor remains. Never combine a single-signature confirmation with a pagination cursor.

### Provider compatibility

Discover registered Solana mainnet wallets with version 0 signing, including late arrivals. Prefer Wallet Standard. Only fall back to a named provider when the corresponding standard wallet is absent. Never switch wallets after rejection or use an ambiguous shared provider. Hide install links unless the operator explicitly selects one missing wallet. Keep mobile pairing conditional on a configured project ID. Hide wallets without compatible transaction support. The account must match the provider and chain before any balance read. Clear old sessions and pending reviews across account changes or removal. Closing the picker cancels pending connections. Keep anonymous market checks, price watchlists and public quotes available.

The Connect wallet dialog dismisses on backdrop click or tap, Escape or its close button. Inside clicks and drags from inside leave it open. Late provider approval after dismissal must not open a portfolio or load account data. Keep trade review protected from accidental backdrop dismissal.

Show a decorative wallet icon next to every provider name in Connect wallet, including install links. Use bundled marks for Phantom, Solflare, Backpack, Jupiter and optional WalletConnect. Additional compatible wallets may supply a bounded base64 image. Never embed extension markup or fetch a provider URL. Missing or broken icons fall back to a wallet glyph. Preserve the full clickable row, text label and mobile fit.

### Connect wallet layout

Prioritize detected providers in full-width rows with single-action labels, recognizable marks and keyboard focus. Omit the network eyebrow. The optional FAIRMARK_INSTALL_WALLET setting allows one official download link for a missing wallet (Phantom, Solflare, Backpack or Jupiter). Unset, none, unknown and already available selections omit the entire install component, including in an empty browser. Never filter detected providers by this setting. Show progress on the selected row, report refresh results and restore focus after a rejection. Explain approval and recovery phrase safety. Keep the dialog usable at 320 px and preserve the wider portfolio and trade views. Both terminal entry points must reference versioned CSS and JS so stale bundles do not hide updated controls.
