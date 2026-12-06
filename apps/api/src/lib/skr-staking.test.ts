import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_GUARDIAN_POOLS,
  GUARDIAN_POOL_DISC,
  GUARDIAN_POOL_MIN_BYTES,
  SKR_STAKE_CONFIG_PDA,
  STAKE_CONFIG_DISC,
  STAKE_CONFIG_MIN_BYTES,
  USER_STAKE_DISC,
  USER_STAKE_MIN_BYTES,
  computeUserStakeAmounts,
  decodeGuardianPool,
  decodeStakeConfig,
  decodeUserStake,
  deriveUserStakePda,
  fetchStakedSkrBalance,
  resetGuardianPoolCacheForTests,
} from "./skr-staking.js";

function writeU128LE(buf: Buffer, offset: number, val: bigint) {
  const mask64 = (1n << 64n) - 1n;
  buf.writeBigUInt64LE(val & mask64, offset);
  buf.writeBigUInt64LE(val >> 64n, offset + 8);
}

function buildStakeConfigBuf(opts: {
  sharePrice: bigint;
  totalShares?: bigint;
  lastVaultAmount?: bigint;
}): Buffer {
  const buf = Buffer.alloc(STAKE_CONFIG_MIN_BYTES);
  buf.set(STAKE_CONFIG_DISC, 0);
  buf[8] = 255;
  buf.writeBigUInt64LE(1_000_000n, 105);
  buf.writeBigUInt64LE(172_800n, 113);
  writeU128LE(buf, 121, opts.totalShares ?? 4_405_729_769_460_497n);
  writeU128LE(buf, 137, opts.sharePrice);
  buf.writeBigUInt64LE(opts.lastVaultAmount ?? 5_243_330_859_714_284n, 185);
  return buf;
}

function buildGuardianPoolBuf(opts?: {
  active?: boolean;
  commissionBps?: number;
  cumulativeCommissionPerShare?: bigint;
  deregisteredSharePrice?: bigint;
}): Buffer {
  const buf = Buffer.alloc(GUARDIAN_POOL_MIN_BYTES);
  buf.set(GUARDIAN_POOL_DISC, 0);
  writeU128LE(buf, 104, 4_405_729_766_070_728n);
  writeU128LE(buf, 120, opts?.cumulativeCommissionPerShare ?? 0n);
  writeU128LE(buf, 136, 1_180_020_876n);
  buf.writeUInt16LE(opts?.commissionBps ?? 0, 168);
  buf[170] = 255;
  buf[171] = opts?.active === false ? 0 : 1;
  writeU128LE(buf, 172, opts?.deregisteredSharePrice ?? 0n);
  return buf;
}

function buildUserStakeBuf(opts: {
  shares: bigint;
  costBasis?: bigint;
  cumulativeCommissionBeforeStaking?: bigint;
  unstakingAmount?: bigint;
  unstakeTimestamp?: bigint;
}): Buffer {
  const buf = Buffer.alloc(USER_STAKE_MIN_BYTES);
  buf.set(USER_STAKE_DISC, 0);
  buf[8] = 253;
  writeU128LE(buf, 105, opts.shares);
  writeU128LE(buf, 121, opts.costBasis ?? 1_000_000_000n);
  writeU128LE(buf, 137, opts.cumulativeCommissionBeforeStaking ?? 0n);
  buf.writeBigUInt64LE(opts.unstakingAmount ?? 0n, 153);
  buf.writeBigInt64LE(opts.unstakeTimestamp ?? 0n, 161);
  return buf;
}

describe("skr-staking Anchor decoder and RPC aggregation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetGuardianPoolCacheForTests();
  });

  it("decodes StakeConfig, GuardianDelegationPool, and UserStake with compounding share_price", () => {
    const cfg = decodeStakeConfig(buildStakeConfigBuf({ sharePrice: 1_180_020_876n }));
    const pool = decodeGuardianPool(buildGuardianPoolBuf({ active: true }));
    const stake = decodeUserStake(
      buildUserStakeBuf({
        shares: 9_346_717_871n,
        unstakingAmount: 500_000_000n,
        unstakeTimestamp: 1_796_447_413n,
      })
    );

    expect(cfg).not.toBeNull();
    expect(pool).not.toBeNull();
    expect(stake).not.toBeNull();
    expect(cfg!.cooldownSeconds).toBe(172_800n);
    expect(cfg!.sharePrice).toBe(1_180_020_876n);

    const amounts = computeUserStakeAmounts(stake!, cfg!, pool!);
    expect(amounts.stakedRaw).toBe(11_029_322_209n);
    expect(amounts.stakedUi).toBeCloseTo(11_029.322209, 6);
    expect(amounts.unstakingUi).toBeCloseTo(500, 6);
  });

  it("applies guardian commission delta and deregistered share price for inactive pools", () => {
    const cfg = decodeStakeConfig(buildStakeConfigBuf({ sharePrice: 1_250_000_000n }))!;
    const activePoolWithComm = decodeGuardianPool(
      buildGuardianPoolBuf({
        active: true,
        commissionBps: 500,
        cumulativeCommissionPerShare: 20_000_000n,
      })
    )!;
    const stake = decodeUserStake(
      buildUserStakeBuf({
        shares: 1_000_000_000n, // 1,000 shares
        cumulativeCommissionBeforeStaking: 5_000_000n,
      })
    )!;

    // Net share price = 1.25 - (0.02 - 0.005) = 1.235 -> 1,235 SKR
    const withComm = computeUserStakeAmounts(stake, cfg, activePoolWithComm);
    expect(withComm.stakedUi).toBeCloseTo(1_235, 6);

    const inactivePool = decodeGuardianPool(
      buildGuardianPoolBuf({
        active: false,
        deregisteredSharePrice: 1_100_000_000n,
      })
    )!;
    const deregistered = computeUserStakeAmounts(stake, cfg, inactivePool);
    expect(deregistered.stakedUi).toBeCloseTo(1_100, 6);
  });

  it("rejects malformed or wrong-discriminator buffers cleanly", () => {
    expect(decodeStakeConfig(Buffer.alloc(10))).toBeNull();
    expect(decodeGuardianPool(Buffer.alloc(GUARDIAN_POOL_MIN_BYTES))).toBeNull();
    expect(decodeUserStake(Buffer.alloc(USER_STAKE_MIN_BYTES))).toBeNull();
  });

  it("derives the exact deterministic UserStake PDA for known mainnet seeds", async () => {
    const pda = await deriveUserStakePda(
      "BGE6p9yjjhWX3SL2ahmEfyGK1mWXXfdMkzDpYMUae52u",
      DEFAULT_GUARDIAN_POOLS[0],
      SKR_STAKE_CONFIG_PDA
    );
    expect(pda).toBe("49jpLWMQFyhLQUTJtf4Ykg77toojg6o1ydDfBM3mzKbQ");
  });

  it("sums staked and unstaking SKR across multiple guardians via batched getMultipleAccounts", async () => {
    const poolA = DEFAULT_GUARDIAN_POOLS[0];
    const poolB = "11111111111111111111111111111111";
    const cfgB64 = buildStakeConfigBuf({ sharePrice: 1_200_000_000n }).toString("base64");
    const poolB64 = buildGuardianPoolBuf().toString("base64");
    const stakeAB64 = buildUserStakeBuf({
      shares: 1_000_000_000n, // 1,200 SKR
      unstakingAmount: 100_000_000n, // 100 SKR
    }).toString("base64");
    const stakeBB64 = buildUserStakeBuf({
      shares: 500_000_000n, // 600 SKR
    }).toString("base64");

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as { method?: string };
      if (body.method === "getProgramAccounts") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: [{ pubkey: poolA }, { pubkey: poolB }],
          }),
          { status: 200 }
        );
      }
      if (body.method === "getMultipleAccounts") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: {
              value: [
                { data: [cfgB64, "base64"] },
                { data: [poolB64, "base64"] },
                { data: [poolB64, "base64"] },
                { data: [stakeAB64, "base64"] },
                { data: [stakeBB64, "base64"] },
              ],
            },
          }),
          { status: 200 }
        );
      }
      return new Response("unexpected", { status: 500 });
    });

    const summary = await fetchStakedSkrBalance(
      "https://rpc.example.test",
      "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(summary.stakedBalance).toBeCloseTo(1_800, 6);
    expect(summary.unstakingBalance).toBeCloseTo(100, 6);
    expect(summary.totalStakedBalance).toBeCloseTo(1_900, 6);
    expect(summary.guardianCount).toBe(2);
    expect(summary.sharePrice).toBeCloseTo(1.2, 6);
  });

  it("falls back to default mainnet guardian pool if getProgramAccounts is rate-limited", async () => {
    const cfgB64 = buildStakeConfigBuf({ sharePrice: 1_100_000_000n }).toString("base64");
    const poolB64 = buildGuardianPoolBuf().toString("base64");
    const stakeB64 = buildUserStakeBuf({ shares: 2_000_000_000n }).toString("base64");

    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as { method?: string };
      if (body.method === "getProgramAccounts") {
        return new Response("Too Many Requests", { status: 429 });
      }
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            value: [
              { data: [cfgB64, "base64"] },
              { data: [poolB64, "base64"] },
              { data: [stakeB64, "base64"] },
            ],
          },
        }),
        { status: 200 }
      );
    });

    const summary = await fetchStakedSkrBalance(
      "https://rpc.example.test",
      "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
    );
    expect(summary.stakedBalance).toBeCloseTo(2_200, 6);
    expect(summary.totalStakedBalance).toBeCloseTo(2_200, 6);
    expect(summary.guardianCount).toBe(1);
  });
});
