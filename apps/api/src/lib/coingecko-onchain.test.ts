import { describe, expect, it } from "vitest";
import {
  NATIVE_SOL_WALLET_ADDRESS,
  WRAPPED_SOL_MINT,
  parseAuthorityActive,
  parseSolanaMultiLogos,
  parseSolanaTokenInfo,
  parseSolanaWalletPnl,
} from "./coingecko-onchain.js";

describe("coingecko-onchain parsers", () => {
  it("detects active vs revoked Solana mint and freeze authorities", () => {
    expect(parseAuthorityActive("no")).toBe(false);
    expect(parseAuthorityActive("revoked")).toBe(false);
    expect(parseAuthorityActive("yes")).toBe(true);
    expect(parseAuthorityActive("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU")).toBe(true);
    expect(parseAuthorityActive(null)).toBeNull();
  });

  it("parses /onchain/networks/solana/tokens/{address}/info into SolanaTokenSecurity", () => {
    const parsed = parseSolanaTokenInfo({
      data: {
        attributes: {
          gt_score: 88.46,
          mint_authority: "no",
          freeze_authority: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
          image_url: "https://coin-images.coingecko.com/tokens/nvdax.png",
          holders: {
            count: 14250,
            distribution_percentage: {
              top_10: "31.42",
            },
          },
        },
      },
    });

    expect(parsed).toEqual({
      gtScore: 88.5,
      mintAuthorityActive: false,
      freezeAuthorityActive: true,
      holdersCount: 14250,
      top10HolderPct: 31.4,
      imageUrl: "https://coin-images.coingecko.com/tokens/nvdax.png",
    });
  });

  it("maps wrapped SOL logo to native SOL wallet address", () => {
    const logos = parseSolanaMultiLogos({
      data: [
        {
          attributes: {
            address: WRAPPED_SOL_MINT,
            image_url: "https://coin-images.coingecko.com/sol.png",
          },
        },
        {
          attributes: {
            address: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
            image_url: "missing.png",
          },
        },
      ],
    });

    expect(logos[WRAPPED_SOL_MINT]).toBe("https://coin-images.coingecko.com/sol.png");
    expect(logos[NATIVE_SOL_WALLET_ADDRESS]).toBe("https://coin-images.coingecko.com/sol.png");
    expect(logos["Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh"]).toBeUndefined();
  });

  it("parses /onchain/wallets/{address}/pnl for Solana token stats and totals", () => {
    const pnl = parseSolanaWalletPnl({
      data: {
        attributes: {
          total_realized_pnl_usd: "420.50",
          total_unrealized_pnl_usd: "118.25",
          networks: [
            {
              network: "solana",
              realized_pnl_usd: "310.00",
              unrealized_pnl_usd: "118.25",
            },
          ],
          token_stats: [
            {
              network: "solana",
              address: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
              realized_pnl_usd: "45.00",
              unrealized_pnl_usd: "118.25",
              total_buy_usd: "1000.00",
            },
            {
              network: "eth",
              address: "0x1234",
              realized_pnl_usd: "110.50",
              unrealized_pnl_usd: "0",
            },
          ],
        },
      },
    });

    expect(pnl.totalRealizedPnlUsd).toBe(310);
    expect(pnl.totalUnrealizedPnlUsd).toBe(118.25);
    expect(pnl.byToken["Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh"]).toEqual({
      realizedPnlUsd: 45,
      unrealizedPnlUsd: 118.25,
      unrealizedPnlPct: 11.83,
    });
    expect(pnl.byToken["0x1234"]).toBeUndefined();
  });
});
