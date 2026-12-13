---
date: 2026-12-13
type: success
status: validated
related_specs:
  - ../specs/01a26e9dfd997049-trading-terminal.md
evidence_links:
  - ../../apps/api/src/lib/order.test.ts
  - ../../apps/api/src/lib/trading-market.test.ts
  - ../../apps/api/src/lib/order-routes.test.ts
---

# Comparing the same quantity across Solana issuers

The legacy mobile check estimates buy-side pressure from a token's reported liquidity. That measure can span multiple pools. In a December 13 NVDA check the service reported about $4.15M total reserve for NVDAX. The first ranked Raydium pool showed about $2.38M minutes later. These observations were taken at different times and illustrate the different measures.

For the trading terminal the price and reserve must come from the same pool. [Pool parsing](../../apps/api/src/lib/trading-pool.ts) verifies the mint's side. The [order model](../../apps/api/src/lib/order.ts) compares a fixed token quantity at each scenario and leaves gaps blank if it cannot support an estimate. A sell stays pinned even when another issuer looks cheaper. Old cached fallback values stay out of the trading client.

## Evidence and limits

On December 13 a local run against live CoinGecko inputs checked $1,000 at the reference mark with a 12 bps assumed fee for Nvidia, Circle and gold. An independent calculation changed token reserves by the requested quantity, solved for cash at constant product and applied the fee. All 14 measurable buy/sell rows matched to the cent. NVDA also had one unavailable pool and a large unit gap. Both were withheld. The [tests](../../apps/api/src/lib/order.test.ts) fix inputs so this check can be repeated without relying on today's quotes.

This establishes arithmetic under the model. Concentrated liquidity, actual routing fees, issue terms and network execution still need separate checks. Before expanding routing, compare estimates with independent executable quotes for each pool type. Keep missing inputs distinct from zero costs.

## Browser verification

The first large-order test showed a misleading summary when every mint failed. An unpriced issuer sorted ahead of a measured depth breach. The [regression test](../../apps/api/src/lib/order.test.ts) now checks that the deepest measured pool with a depth breach supplies the reason ahead of missing data. Pins always take priority.

The [browser smoke test](../../apps/api/scripts/smoke.mjs) exercises the chart range, watchlist, half/base/double sizes, venue view, pinned sell and replay, live JSON API, mobile market search, Desk break-even and provider outage recovery. See the [terminal](../screenshots/01a26e9dfd9a7d98/terminal.png), [large order](../screenshots/01a26e9dfd9a7d98/risk.png), [API](../screenshots/01a26e9dfd9a7d98/api.png) and [mobile](../screenshots/01a26e9dfd9a7d98/mobile.png) captures. The outage is simulated in the browser. Order data in the captures came from the live provider.

## Display boundary

The first API release used browser request metadata to limit access to the terminal's market object. A non-browser client controls its own headers. The web release instead [renders the display on the server](../../apps/api/src/web/presentation.ts). The terminal receives HTML with chart coordinates and formatted tooltip labels. The [route test](../../apps/api/src/lib/order-routes.test.ts) sends the same metadata as a browser and checks that the original series and provider object are absent. Display remains public and can be read by visitors. Request metadata is a browser isolation measure only. The existing native app endpoints are unchanged.

## Footer placement

On December 13, a 1000 × 1500 browser left 325 px of unused space below the terminal footer. A 1920 × 1200 window needed 36 px of extra scrolling because the market list sized itself independently of the rest of the page. At 320 px on the status page the duplicate Install action pushed the header 42 px past the viewport, wider than the footer.

The page now fills at least the visible viewport. The catalog scrolls within its grid row. The terminal and supporting pages keep footers in normal flow after long content, with links that wrap on small screens. At narrow widths the public header keeps the Install link and drops its duplicate button. [Browser geometry checks](../../apps/api/scripts/smoke.mjs) cover desktop, tablet, phone, a long venue list and a provider outage. [Storybook](../../apps/api/src/web/terminal.stories.ts) includes short and long examples.

## Terms and disclosure review

On December 13 the public terms covered four topics while the repository copy contained five sections. The service described data as real-time even though inputs have different ages. The Seeker landing page promised complete risk detection. Public privacy copy also contradicted the [wallet lookup cache](../../apps/api/src/lib/coingecko.ts). We replaced those claims with limits a reader can check against the product. A cache entry can stay in memory after its freshness window expires.

[One versioned source](../../apps/api/src/lib/terms.ts) renders the HTML and downloadable Markdown. [Tests](../../apps/api/src/lib/public-pages.test.ts) compare the file with the repository copy and check that every paragraph appears on the web. The [browser suite](../../apps/api/scripts/smoke.mjs) checks the API notice, section links, download and header clearance. The original mobile style put the page label behind the floating navigation at 390 px. The regression test now covers narrow phones.

Manual check buttons link the terms before submission. OpenAPI describes the terms and the order endpoint returns a link. These notices do not record acceptance. An automatic check, opening a store listing or a response header cannot establish what an individual read or agreed to. The release leaves native binaries, payments and signing unchanged.

### Review before expanding distribution

- Reconfirm operator identity, business address, country, registry and contact details for the markets served. Use verified public details only. Consider [EU e-commerce disclosures and reproducible terms, Articles 5 and 10](https://eur-lex.europa.eu/eli/dir/2000/31/2024-02-17/eng) where applicable.
- Check integration permissions and end-user requirements against [CoinGecko API Terms](https://www.coingecko.com/en/api_terms), especially the obligations for products offered to others, and [data licensing](https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses). Attribution alone cannot grant onward distribution rights.
- Review product conduct, target jurisdictions, wallet flows, consumer remedies and evidence of consent with qualified counsel. [ESMA guidance, paragraphs 64–65](https://www.esma.europa.eu/sites/default/files/2023-07/ESMA35-43-3861_Supervisory_briefing_on_understanding_the_definition_of_advice_under_MiFID_II.pdf) explains why a disclaimer alone cannot determine regulatory status. [Consumer guidance](https://europa.eu/youreurope/citizens/consumers/unfair-treatment/unfair-contract-terms/index_en.htm) and [Brussels I, Articles 17–19](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32012R1215) informed the limits on exclusions and forum selection. Applicability depends on the specific service and parties.

## Terminal link previews and social checks

The terminal and API playground originally served identical head tags and had no preview. Both now include a static [web image](../../apps/api/public/assets/terminal-v1.png) and page-specific titles, descriptions and canonical share URLs. The earlier Seeker asset remains available. The [terminal test](../../apps/api/src/web/terminal.test.ts) checks metadata and PNG dimensions.

The [cost draft tool](../../scripts/generate-order-post.mjs) makes one simulation, prints a separate reply and stops on missing, inconsistent, stale or oversized results. A live run exposed an overlong draft when all three costs had decimal places. Shorter copy preserves the fee, limit, warnings, calculation time, attribution and delayed-input caveat. The terminal URL selects the market only, so the reply gives the remaining settings.

## Campaign release

The [December 13 campaign](../../launch-kit/web-api/README.md) uses dated checks for NVDAX and explains why an estimate under the cost limit still returned a warning. A larger order produced a depth refusal and a null cost. Full-resolution videos have a separate attachment version to fit PostHeat. Visual checks caught an overlapping square timestamp and a receipt barcode that extended beyond the paper edge. Final five-scene checks cover every aspect ratio. The portable package validates the copy against the Markdown and contains no scheduled times.

PostHeat Desktop imported and verified 22 drafts, nine reference notes and ten distinct attachments through the signed-in session. The 18 existing queue slots stayed unchanged. No post was scheduled or published. A follow-up check in Desktop 0.0.142 confirmed the launch title and decoded the 25-second video preview. When using an external composer, attach the full-size film separately. The [campaign guide](../../launch-kit/web-api/README.md) links the masters and copy.

## Wallet execution

Two unsigned mainnet probes for NVDAX reached Jupiter route validation and correctly stopped at the unfunded account on both sides. A provider response has no authority to alter the platform fee, wallet, paired mint or minimum. The web API accepts decimal strings and creates the route itself. Check [wallet acceptance criteria](../specs/01a26e9dfd997049-trading-terminal.md#mainnet-wallet-and-swap-acceptance-criteria) before changing any send path. No funded transaction was sent. The [history parser](../../apps/api/src/lib/trade-history.ts) checks token deltas and verifies attribution independently of the memo.

The first Docker build stopped at npm ci before traffic switched. The development lockfile omitted two platform-specific optional peer entries for utf-8-validate. Regenerating with the production npm major and checking a clean dry run restored reproducibility.

Wallet browser tests exercised public-address lookup and buy and sell pricing with live providers. An isolated Wallet Standard fixture then proved that editing the amount cancels permission, explicit review prompts once, and the signature appears in local history. Simulation fixtures decode the compiled v0 memo and verify both directions, failed execution and the wrong fee. To avoid false fee mismatches when two traders pay at once, use the transaction’s own SPL transfer instruction. For quotes, floor the minimum locally even if Jupiter rounds up. Exclude unrelated same-account transfers when calculating fills.

A 375 px phone screenshot exposed a truncated mint and a floating close button over the Sell control. The wallet sheet now scrolls below a separate header, wraps the complete address and retains user limits when switching sides. [Browser regression](../../apps/api/scripts/wallet-smoke.mjs) checks the mint and non-overlapping header.

An active wallet can have ten signatures without a single swap. The [history service](../../apps/api/src/lib/trade-history.ts) now advances using [Solana’s before parameter](https://solana.com/docs/rpc/http/getsignaturesforaddress) even when a page has zero matching fills. The browser requests each older page on demand. A partial response flags missing reads.

## Wallet launch verification

The production browser check loaded a public test address and live Jupiter buy and sell quotes. The signing test used a mock extension in a fresh browser with the broadcast endpoint blocked. No funded mainnet trade was attempted. A finalized RPC read verified the configured USDC recipient’s mint, vault owner and initialized state. Browser pairing through WalletConnect still needs the site’s Reown project ID. The [wallet campaign](../../launch-kit/web-api/06-high-volume-content-bank.md#wallet-release) has six new drafts with six images. PostHeat verified all six with zero skipped. Existing queue count remained 18.

## Connected portfolios and provider compatibility

The browser now requests holdings and recent swaps only for the connected account. Anonymous price checks and market watchlists remain available. Direct API clients can still query public chain data.

The picker discovers Solana mainnet Wallet Standard providers with version 0 signing support, rechecks late arrivals and hides the optional install link by default. Phantom, Solflare and Backpack have dedicated injected fallbacks when there is no matching registration. Never retry a rejected connection through another provider or bind a shared browser alias. See [adapter tests](../../apps/api/src/web/wallet-adapter.test.ts) and [browser checks](../../apps/api/scripts/wallet-smoke.mjs). Browser checks use isolated wallet fixtures. Extension versions, mobile devices and funded signing still require device verification.

Clicking or tapping the backdrop now closes Connect wallet and invalidates pending requests immediately. Inside clicks and drags out of the dialog leave it open. The browser test exercises late approval after dismissal and all three dedicated signing paths with an ephemeral zero-value fixture and intercepted RPC. It never submits a transaction to Solana.

## Wallet icons in the connection dialog

The same local marks identify Phantom, Solflare, Backpack and Jupiter in the connection list and optional installation link. WalletConnect has its own mark when enabled. Other Wallet Standard providers can supply base64 image data up to 128 KiB encoded. Invalid or missing images leave a neutral wallet glyph beside the text. The dialog never requests an icon from a provider URL.

[Chrome checks](../../apps/api/scripts/wallet-smoke.mjs) verify the three injected providers at 375 px, then register another provider and simulate a broken icon. The connection target stays available. [Storybook](../../apps/api/src/web/wallet.stories.ts) covers installed, partially installed and empty lists.

## Compact connection dialog

The picker uses a single action per detected wallet. The active row shows pending approval and regains keyboard focus on rejection. The network label and default install section are gone. Choosing one provider with `FAIRMARK_PROMO_WALLET` in [the API environment](../../apps/api/.env.example) enables its official download link only while absent. The [browser checks](../../apps/api/scripts/wallet-smoke.mjs) cover the default and optional Backpack configuration, late registration, the pictured Phantom, Solflare and Jupiter combination and narrow screens.

The production edge served stable entry URLs with four hours of browser caching. [Terminal routes](../../apps/api/src/lib/terminal-routes.ts) now give both assets a shared revision derived from the built JavaScript and CSS. Reloading either page retrieves the matching pair after a release.
