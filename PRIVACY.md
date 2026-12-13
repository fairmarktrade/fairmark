# FairMark Privacy Policy

**Last updated:** December 13, 2026

**Publisher:** Soona (`com.fairmark.seeker`)  
**Live policy URL:** https://fairmark.trade/privacy

## 1. Non-Custodial by Design

FairMark provides pre-trade checks, connected portfolios and optional swaps. The web terminal supports compatible Solana Wallet Standard wallets, the Phantom, Solflare and Backpack browser providers and, where configured, WalletConnect. The Seeker app uses Solana Mobile Wallet Adapter (MWA).

- FairMark **never** creates, imports, requests, transmits, or stores private keys, seed phrases, or Seed Vault credentials.
- Your wallet signs transactions only after you approve them. Connecting a wallet shares its public address without authorizing a swap.

## 2. Information We Do Not Collect

- No account, email, phone number or KYC profile required to run an order check.
- FairMark does not use wallet activity for advertising.
- No persistent database of user wallet addresses, watchlists, or trade history on FairMark servers.

## 3. Data Stored Locally on Your Device

The web terminal stores watchlists and saved order inputs in browser storage. Saved checks require a fresh request to see a verdict.

The browser also stores swap receipts by wallet address, including transaction signatures, quoted amounts and timestamps. Anyone with access to the browser profile may see these records. Disconnecting a wallet does not clear them. Clear site data to remove the local copies. Public transactions remain visible and can appear again in activity lookups.

The Seeker client stores lightweight preferences inside on-device Android storage (`AsyncStorage` / widget `SharedPreferences`):

- Selected Solana cluster (`mainnet-beta` / `devnet`) and optional custom proxy URL.
- Your pinned watchlist tickers and local list of on-chain Consensus Proof Memo signatures you chose to stamp.
- Cached Home-Screen Widget snapshots for fast Android widget updates.

Uninstalling the app or clearing app storage removes all local data immediately.

## 4. Network Requests & Third-Party Services

Search queries and order inputs are sent to the FairMark API. IP-based request counters for order checks stay in memory for up to one minute. The browser requests market icons from CoinGecko. Choosing to email the Desk pilot shares your message and sender address with the publisher.

To display live market consensus, token safety, portfolio balances, and swap quotes, the app communicates with:

- **FairMark API and CoinGecko.** Loading a connected portfolio sends your public address to FairMark. The public API also accepts wallet addresses directly. We request balances and, when available, profit or loss estimates from CoinGecko (`Data by Coingecko API`). The in-memory cache can contain addresses in lookup keys and public portfolio responses until replacement, eviction or process restart. Cache freshness windows do not set deletion times.
- **Wallet providers.** Your wallet receives connection and approval requests. If you choose WalletConnect, its services may process connection metadata such as your IP address and session identifiers under the [WalletConnect privacy notice](https://walletconnect.com/privacy).
- **Jupiter and Solana RPC providers.** Jupiter receives swap details such as your public address, mints, amounts and slippage settings to prepare instructions. RPC providers receive addresses and transaction queries for public data such as recent Jupiter swaps involving USDC, `.skr` domains, SGT ownership and SKR balances. They also receive unsigned transactions for simulation before you decide whether to sign.
- **Site resources:** Seeker and information pages request fonts from Google Fonts. Resource providers can receive your IP address and browser request metadata.
- **Cloudflare Edge:** Routes HTTPS traffic to `fairmark.trade` for TLS termination and DDoS protection under Cloudflare's standard network security practices.
- **Solana blockchain.** Submitted transactions can permanently expose wallet addresses, amounts, signatures and memos. Each web swap includes a revenue memo identifying the service and product with an opaque reference. Others may link this public activity to you. FairMark cannot erase it.

## 5. Children's Privacy

FairMark is intended for users aged 18+ and is not directed to children under 13.

## 6. Changes & Contact

Updates to this policy are published at https://fairmark.trade/privacy and in this repository. For privacy questions or requests to access, correct, delete or restrict processing of personal data, email [Soona](mailto:code@chainsona.dev). Do not post personal details publicly. You may complain to your local data protection authority. See the [Terms of Use](./TERMS.md).
