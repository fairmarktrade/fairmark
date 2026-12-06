# FairMark Privacy Policy

**Last updated:** December 6, 2026  
**Publisher:** MaikersHQ (`com.fairmark.seeker`)  
**Live policy URL:** https://fairmark.maikers.com/privacy

## 1. Non-Custodial by Design

FairMark is a non-custodial pre-trade market intelligence and Solana Mobile Wallet Adapter (MWA) client built for Solana Seeker.

- FairMark **never** creates, imports, requests, transmits, or stores private keys, seed phrases, or Seed Vault credentials.
- All transaction signing happens exclusively inside your Seeker Seed Vault / MWA-compatible wallet app after explicit biometric or user confirmation.

## 2. Information We Do Not Collect

- No user accounts, sign-ups, emails, phone numbers, or KYC profiles.
- No third-party advertising SDKs, behavioral analytics trackers, or crash-reporting telemetry that identifies users.
- No persistent database of user wallet addresses, watchlists, or trade history on FairMark servers.

## 3. Data Stored Locally on Your Device

FairMark stores lightweight preferences solely inside on-device Android storage (`AsyncStorage` / widget `SharedPreferences`):

- Selected Solana cluster (`mainnet-beta` / `devnet`) and optional custom proxy URL.
- Your pinned watchlist tickers and local list of on-chain Consensus Proof Memo signatures you chose to stamp.
- Cached Home-Screen Widget snapshots for fast Android widget updates.

Uninstalling the app or clearing app storage removes all local data immediately.

## 4. Network Requests & Third-Party Services

To display live market consensus, token safety, portfolio balances, and swap quotes, the app communicates with:

- **FairMark API Proxy (`https://fairmark.maikers.com`):** Transiently fetches and caches public market data from **CoinGecko API** (`Data by Coingecko API`), public Solana RPC state (`.skr` domain, SGT ownership, liquid & staked SKR balances), and **Jupiter** swap quotes/transactions. When you connect a wallet, your public Solana address is forwarded solely to retrieve public on-chain balances and build unsigned swap transactions; FairMark does not store wallet-to-IP logs or build user profiles.
- **Cloudflare Edge:** Routes HTTPS traffic to `fairmark.maikers.com` for TLS termination and DDoS protection under Cloudflare's standard network security practices.
- **Solana Blockchain & RPC Providers:** Signed transactions and on-chain Memo attestations you approve are broadcast to the public Solana network and are permanently visible on-chain.

## 5. Children's Privacy

FairMark is intended for users aged 18+ and is not directed to children under 13.

## 6. Changes & Contact

Updates to this policy are published at https://fairmark.maikers.com/privacy and in this repository. For privacy inquiries, open an issue at https://github.com/MaikersHQ/fairmark or contact MaikersHQ via the support email listed on our Solana dApp Store publisher listing.
