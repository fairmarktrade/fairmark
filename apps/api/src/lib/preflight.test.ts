import { describe, expect, it } from "vitest";
import { buildPreflight, type PreflightMint } from "./preflight.js";

const mint = (
  over: Partial<PreflightMint> & Pick<PreflightMint, "symbol" | "solanaMint">,
): PreflightMint => ({
  issuerName: "Test Issuer",
  priceUsd: 100,
  bpsVsConsensus: 0,
  liquidityUsd: 1_000_000,
  symbolCollision: false,
  ...over,
});

describe("FairMark size-aware preflight", () => {
  it("blocks an order that is too large for the pool even when the price looks fair", () => {
    const thin = mint({ symbol: "THIN", solanaMint: "thin1111", liquidityUsd: 8_000 });
    const small = buildPreflight({ consensusMarkUsd: 100, solanaMints: [thin] }, { sizeUsd: 200 });
    const large = buildPreflight(
      { consensusMarkUsd: 100, solanaMints: [thin] },
      { sizeUsd: 1_000 },
    );

    expect(small.decision).toBe("WARN");
    expect(large.decision).toBe("BLOCK");
    expect(large.recommended?.reasons.join(" ")).toContain("% of pool depth");
  });

  it("routes to the cheaper mint at size, netting slippage out of the edge", () => {
    const cheapThin = mint({
      symbol: "CHEAP",
      solanaMint: "cheap111",
      bpsVsConsensus: -400,
      liquidityUsd: 6_000,
    });
    const dearDeep = mint({
      symbol: "DEAR",
      solanaMint: "dear1111",
      bpsVsConsensus: 30,
      liquidityUsd: 5_000_000,
    });

    const small = buildPreflight(
      { consensusMarkUsd: 100, solanaMints: [cheapThin, dearDeep] },
      { sizeUsd: 150 },
    );
    const large = buildPreflight(
      { consensusMarkUsd: 100, solanaMints: [cheapThin, dearDeep] },
      { sizeUsd: 3_000 },
    );

    expect(small.recommended?.symbol).toBe("CHEAP");
    expect(large.recommended?.symbol).toBe("DEAR");
    expect(large.recommended?.netEdgeBps).toBeLessThan(0);
  });

  it("blocks a unit/scale mismatch rather than calling it a discount", () => {
    const gramGold = mint({
      symbol: "VNXAU",
      solanaMint: "vnxau111",
      priceUsd: 119.2,
      bpsVsConsensus: -9_685,
      liquidityUsd: 800_000,
    });

    const result = buildPreflight(
      { consensusMarkUsd: 3_785, solanaMints: [gramGold] },
      { sizeUsd: 500 },
    );

    expect(result.decision).toBe("BLOCK");
    expect(result.recommended?.reasons).toContain("Unit or scale mismatch versus consensus mark");
  });

  it("warns and leaves the edge unverified when pool depth is missing", () => {
    const unknownDepth = mint({ symbol: "NODATA", solanaMint: "nodata11", liquidityUsd: null });

    const result = buildPreflight(
      { consensusMarkUsd: 100, solanaMints: [unknownDepth] },
      { sizeUsd: 250 },
    );

    expect(result.decision).toBe("WARN");
    expect(result.recommended?.netEdgeBps).toBeNull();
    expect(result.recommended?.impactPctOfLiquidity).toBeNull();
  });

  it("pins an explicitly requested mint instead of the best one", () => {
    const best = mint({ symbol: "BEST", solanaMint: "best1111", bpsVsConsensus: -50 });
    const other = mint({ symbol: "OTHER", solanaMint: "other111", bpsVsConsensus: 120 });

    const result = buildPreflight(
      { consensusMarkUsd: 100, solanaMints: [best, other] },
      { sizeUsd: 500, mint: "other111" },
    );

    expect(result.recommended?.symbol).toBe("OTHER");
    expect(result.alternatives[0]?.symbol).toBe("BEST");
  });

  it("blocks with no recommendation when nothing on Solana is priced", () => {
    const unpriced = mint({ symbol: "GONE", solanaMint: "gone1111", priceUsd: null });

    const result = buildPreflight(
      { consensusMarkUsd: 100, solanaMints: [unpriced] },
      { sizeUsd: 100 },
    );

    expect(result.decision).toBe("BLOCK");
    expect(result.recommended).toBeNull();
    expect(result.summary).toContain("No Solana mint carries a live quote");
  });
});
