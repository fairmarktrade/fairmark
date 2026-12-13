# FairMark Privacy Policy

**Last updated:** December 13, 2026

**Publisher:** Soona (`com.fairmark.seeker`)  
**Live policy URL:** https://fairmark.trade/privacy

## 1. Non-Custodial by Design

FairMark provides pre-trade market checks through a web terminal and API. Its Seeker client uses Solana Mobile Wallet Adapter (MWA).

- FairMark **never** creates, imports, requests, transmits, or stores private keys, seed phrases, or Seed Vault credentials.
- All transaction signing happens exclusively inside your Seeker Seed Vault / MWA-compatible wallet app after explicit biometric or user confirmation.

## 2. Information We Do Not Collect

- No account, email, phone number or KYC profile required to run an order check.
- No third-party advertising SDKs, behavioral analytics trackers, or crash-reporting telemetry that identifies users.
- No persistent database of user wallet addresses, watchlists, or trade history on FairMark servers.

## 3. Data Stored Locally on Your Device

The web terminal stores watchlists and saved order inputs in browser storage. Clear site data to remove them. Saved checks require a fresh request to see a verdict.

The Seeker client stores lightweight preferences inside on-device Android storage (`AsyncStorage` / widget `SharedPreferences`):

- Selected Solana cluster (`mainnet-beta` / `devnet`) and optional custom proxy URL.
- Your pinned watchlist tickers and local list of on-chain Consensus Proof Memo signatures you chose to stamp.
- Cached Home-Screen Widget snapshots for fast Android widget updates.

Uninstalling the app or clearing app storage removes all local data immediately.

## 4. Network Requests & Third-Party Services

Search queries and order inputs are sent to the FairMark API. IP-based request counters for order checks stay in memory for up to one minute. The browser requests market icons from CoinGecko. Choosing to email the Desk pilot shares your message and sender address with the publisher.

To display live market consensus, token safety, portfolio balances, and swap quotes, the app communicates with:

- **FairMark API Proxy (`https://fairmark.trade`):** Transiently fetches and caches public market data from **CoinGecko API** (`Data by Coingecko API`), public Solana RPC state (`.skr` domain, SGT ownership, liquid & staked SKR balances), and **Jupiter** swap quotes/transactions. Public wallet addresses can be sent to CoinGecko for balances and profit or loss estimates, to Solana RPC providers for public chain information and to Jupiter to build a swap. The in-memory cache can contain addresses in lookup keys and public portfolio responses until replacement, eviction or process restart. Cache freshness windows do not set deletion times.
- **Site resources:** Seeker and information pages request fonts from Google Fonts. Resource providers can receive your IP address and browser request metadata.
- **Cloudflare Edge:** Routes HTTPS traffic to `fairmark.trade` for TLS termination and DDoS protection under Cloudflare's standard network security practices.
- **Solana Blockchain & RPC Providers:** Signed transactions and on-chain Memo attestations you approve are broadcast to the public Solana network and are permanently visible on-chain.

## 5. Children's Privacy

FairMark is intended for users aged 18+ and is not directed to children under 13.

## 6. Changes & Contact

Updates to this policy are published at https://fairmark.trade/privacy and in this repository. For privacy questions or requests to access, correct, delete or restrict processing of personal data, email [Soona](mailto:code@chainsona.dev). Do not post personal details publicly. You may complain to your local data protection authority. See the [Terms of Use](./TERMS.md).
