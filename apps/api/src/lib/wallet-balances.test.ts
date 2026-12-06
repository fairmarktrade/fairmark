import { describe, expect, it } from "vitest";
import {
  NATIVE_SOL_WALLET_ADDRESS,
  WRAPPED_SOL_MINT,
  parseSolanaMultiTokens,
} from "./coingecko-onchain.js";
import {
  SKR_TOKEN_MINT,
  enrichAndFilterWalletBalances,
  mergeStakedSkrBalance,
  parseWalletBalancesPayload,
  selectAddressesForTokenMeta,
} from "./wallet-balances.js";

describe("wallet-balances enrichment and unknown/spam token filter", () => {
  it("hides unpriced 0-decimal NFT/SGT unknown tokens and preserves native SOL", () => {
    const parsed = parseWalletBalancesPayload({
      data: {
        attributes: {
          balances: [
            {
              network: "solana",
              address: NATIVE_SOL_WALLET_ADDRESS,
              token_type: "native",
              name: "Solana",
              symbol: "SOL",
              decimals: 9,
              coingecko_coin_id: "solana",
              balance: "0.029",
              price_usd: "56.55",
              value_usd: "1.64",
            },
            {
              network: "solana",
              address: "HyU5k4ZKMkLNnbuZDAGvwxTXbxubAcdJNYcotAre2fBL",
              token_type: "spl",
              name: null,
              symbol: null,
              decimals: 0,
              coingecko_coin_id: null,
              balance: "1.0",
              price_usd: null,
              value_usd: null,
              total_reserve_in_usd: null,
            },
          ],
        },
      },
    });

    const meta = parseSolanaMultiTokens({
      data: [
        {
          attributes: {
            address: WRAPPED_SOL_MINT,
            symbol: "SOL",
            name: "Wrapped SOL",
            image_url: "https://coin-images.coingecko.com/sol.png",
            coingecko_coin_id: "solana",
            price_usd: "56.55",
          },
        },
      ],
    });

    const result = enrichAndFilterWalletBalances(parsed, meta, {});
    expect(result.balances).toHaveLength(1);
    expect(result.balances[0].symbol).toBe("SOL");
    expect(result.balances[0].name).toBe("Solana");
    expect(result.balances[0].imageUrl).toBe("https://coin-images.coingecko.com/sol.png");
    expect(result.hiddenTokenCount).toBe(1);
    expect(result.hiddenMints).toEqual(["HyU5k4ZKMkLNnbuZDAGvwxTXbxubAcdJNYcotAre2fBL"]);
    expect(result.totalValueUsd).toBeCloseTo(1.64, 2);
  });

  it("recovers missing symbol/name from /tokens/multi and core Seeker SKR fallback", () => {
    const parsed = parseWalletBalancesPayload({
      data: {
        attributes: {
          balances: [
            {
              network: "solana",
              address: "SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3",
              token_type: "spl",
              name: null,
              symbol: null,
              decimals: 6,
              coingecko_coin_id: null,
              balance: "500",
              price_usd: "0.01",
              value_usd: "5.0",
            },
            {
              network: "solana",
              address: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
              token_type: "spl",
              name: "UNKNOWN",
              symbol: "?",
              decimals: 8,
              coingecko_coin_id: null,
              balance: "2",
              price_usd: null,
              value_usd: null,
            },
          ],
        },
      },
    });

    const meta = parseSolanaMultiTokens({
      data: [
        {
          attributes: {
            address: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
            symbol: "NVDAx",
            name: "NVIDIA xStock",
            image_url: "https://coin-images.coingecko.com/nvdax.png",
            coingecko_coin_id: "nvidia-xstock",
            price_usd: "135.5",
          },
        },
      ],
    });

    const result = enrichAndFilterWalletBalances(parsed, meta, {});
    expect(result.balances).toHaveLength(2);
    expect(result.balances[0].symbol).toBe("NVDAX");
    expect(result.balances[0].name).toBe("NVIDIA xStock");
    expect(result.balances[0].valueUsd).toBeCloseTo(271, 2);
    expect(result.balances[1].symbol).toBe("SKR");
    expect(result.balances[1].name).toBe("Seeker");
    expect(result.hiddenTokenCount).toBe(0);
  });

  it("filters phishing airdrops, spoofed tickers, dust, and illiquid fake-reserve clones", () => {
    const parsed = parseWalletBalancesPayload({
      data: {
        attributes: {
          balances: [
            {
              network: "solana",
              address: "SPCXxcqXj6e5dJDVNovHN8744zkbhM2bYudU45BimGb",
              name: "SpaceX - Backpack Securities",
              symbol: "SPCX",
              decimals: 6,
              coingecko_coin_id: "spacex-backpack-securities",
              balance: "10",
              price_usd: "132.0",
              value_usd: "1320.0",
              total_reserve_in_usd: "4187076.2",
            },
            {
              network: "solana",
              address: "skDGuSDyKYGbYTWnMCNcPeDd4vHUxAsMNVVxxUfpump",
              name: "ADA",
              symbol: "ADA",
              decimals: 6,
              coingecko_coin_id: null,
              balance: "202047545",
              price_usd: "0.000126",
              value_usd: "25515.42",
              total_reserve_in_usd: "27276.33",
            },
            {
              network: "solana",
              address: "4dPsXmDnZz9YbSC92iV8PUrf8FRHqBGqUYwJqqehpump",
              name: "Shit Outta Luck",
              symbol: "SOL",
              decimals: 6,
              coingecko_coin_id: null,
              balance: "500000000",
              price_usd: "0.000005",
              value_usd: "2500.0",
              total_reserve_in_usd: "25000.0",
            },
            {
              network: "solana",
              address: "PhishMint1111111111111111111111111111111111",
              name: "Claim 5000 USDC at drop.xyz",
              symbol: "CLAIM",
              decimals: 6,
              coingecko_coin_id: null,
              balance: "100",
              price_usd: "1.0",
              value_usd: "100.0",
              total_reserve_in_usd: "50000.0",
            },
            {
              network: "solana",
              address: "DustMint11111111111111111111111111111111111",
              name: "Tiny Dust",
              symbol: "DUST",
              decimals: 6,
              coingecko_coin_id: "tiny-dust",
              balance: "1",
              price_usd: "0.002",
              value_usd: "0.002",
              total_reserve_in_usd: "100000.0",
            },
          ],
        },
      },
    });

    const result = enrichAndFilterWalletBalances(parsed, {}, {});
    expect(result.balances.map((b) => b.symbol)).toEqual(["SPCX"]);
    expect(result.totalValueUsd).toBeCloseTo(1320, 2);
    expect(result.hiddenTokenCount).toBe(4);
  });

  it("prioritizes native, listed, and unknown-symbol mints when selecting /tokens/multi addresses", () => {
    const parsed = parseWalletBalancesPayload({
      data: {
        attributes: {
          balances: [
            {
              address: "Unlisted11111111111111111111111111111111111",
              symbol: "MEME",
              name: "Meme",
              balance: "10",
              price_usd: "100",
              value_usd: "1000",
              coingecko_coin_id: null,
            },
            {
              address: NATIVE_SOL_WALLET_ADDRESS,
              symbol: "SOL",
              name: "Solana",
              balance: "1",
              price_usd: "55",
              value_usd: "55",
              coingecko_coin_id: "solana",
            },
            {
              address: "UnknownMint11111111111111111111111111111111",
              symbol: null,
              name: null,
              balance: "5",
              price_usd: null,
              value_usd: null,
              coingecko_coin_id: null,
            },
          ],
        },
      },
    });

    const selected = selectAddressesForTokenMeta(parsed, 2);
    expect(selected).toEqual([
      WRAPPED_SOL_MINT,
      "UnknownMint11111111111111111111111111111111",
    ]);
  });

  it("injects priced Seeker (Staked) holding row and updates totalValueUsd", () => {
    const base = [
      {
        tokenAddress: NATIVE_SOL_WALLET_ADDRESS,
        symbol: "SOL",
        name: "Solana",
        network: "solana",
        balance: 0.1,
        priceUsd: 60,
        valueUsd: 6,
        imageUrl: null,
      },
    ];
    const merged = mergeStakedSkrBalance({
      balances: base,
      skrStakedBalance: 10_000,
      skrUnstakingBalance: 500,
      skrMeta: {
        priceUsd: 0.008,
        imageUrl: "https://coin-images.coingecko.com/skr.png",
      },
    });
    expect(merged.balances).toHaveLength(2);
    expect(merged.balances[0].tokenAddress).toBe(`${SKR_TOKEN_MINT}:staked`);
    expect(merged.balances[0].symbol).toBe("SKR");
    expect(merged.balances[0].name).toBe("Seeker (Staked + Unstaking)");
    expect(merged.balances[0].balance).toBe(10_500);
    expect(merged.balances[0].valueUsd).toBeCloseTo(84, 2);
    expect(merged.balances[0].imageUrl).toBe("https://coin-images.coingecko.com/skr.png");
    expect(merged.totalValueUsd).toBeCloseTo(90, 2);
  });
});
