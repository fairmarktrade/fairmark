import { address, getAddressEncoder, getProgramDerivedAddress } from "@solana/kit";

// Official Solana Mobile SKR Staking Anchor Program (verified via on-chain IDL 4aAEUKCcju9iAEAgdeaNz4RC7sCPv63q5g714nw4QY68)
export const SKR_STAKING_PROGRAM = "SKRskrmtL83pcL4YqLWt6iPefDqwXQWHSw9S9vz94BZ";
export const SKR_STAKE_CONFIG_PDA = "4HQy82s9CHTv1GsYKnANHMiHfhcqesYkK6sB3RDSYyqw";
export const DEFAULT_GUARDIAN_POOLS = [
  "DPJ58trLsF9yPrBa2pk6UaRkvqW8hWUYjawe788WBuqr",
] as const;

export const SKR_DECIMALS = 6;
export const SHARE_PRICE_PRECISION = 1_000_000_000n;

// Exact 8-byte Anchor discriminators from on-chain IDL
export const STAKE_CONFIG_DISC = Uint8Array.from([238, 151, 43, 3, 11, 151, 63, 176]);
export const GUARDIAN_POOL_DISC = Uint8Array.from([133, 238, 255, 214, 215, 11, 189, 23]);
export const USER_STAKE_DISC = Uint8Array.from([102, 53, 163, 107, 9, 138, 87, 153]);
const GUARDIAN_POOL_DISC_B58 = "PQKmcjEYKXU";

export const STAKE_CONFIG_MIN_BYTES = 193;
export const GUARDIAN_POOL_MIN_BYTES = 188;
export const USER_STAKE_MIN_BYTES = 169;

const GUARDIAN_CACHE_TTL_MS = 15 * 60_000;
const addressEncoder = getAddressEncoder();
const textEncoder = new TextEncoder();

export interface DecodedStakeConfig {
  bump: number;
  minStakeAmount: bigint;
  cooldownSeconds: bigint;
  totalShares: bigint;
  sharePrice: bigint;
  commissionWeightSum: bigint;
  cumulativeCommissionPerShare: bigint;
  lastVaultAmount: bigint;
}

export interface DecodedGuardianPool {
  totalShares: bigint;
  cumulativeCommissionPerShare: bigint;
  lastSharePrice: bigint;
  accruedCommission: bigint;
  commissionBps: number;
  bump: number;
  active: boolean;
  deregisteredSharePrice: bigint;
}

export interface DecodedUserStake {
  bump: number;
  shares: bigint;
  costBasis: bigint;
  cumulativeCommissionBeforeStaking: bigint;
  unstakingAmount: bigint;
  unstakeTimestamp: bigint;
}

export interface StakedSkrSummary {
  stakedBalance: number;
  unstakingBalance: number;
  totalStakedBalance: number;
  guardianCount: number;
  sharePrice: number | null;
}

function hasDiscriminator(buf: Buffer, disc: Uint8Array): boolean {
  if (buf.length < disc.length) return false;
  for (let i = 0; i < disc.length; i++) {
    if (buf[i] !== disc[i]) return false;
  }
  return true;
}

function readU128LE(buf: Buffer, offset: number): bigint {
  const lo = buf.readBigUInt64LE(offset);
  const hi = buf.readBigUInt64LE(offset + 8);
  return lo + (hi << 64n);
}

export function roundSkrUi(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function decodeStakeConfig(buf: Buffer): DecodedStakeConfig | null {
  if (buf.length < STAKE_CONFIG_MIN_BYTES || !hasDiscriminator(buf, STAKE_CONFIG_DISC)) {
    return null;
  }
  return {
    bump: buf[8]!,
    minStakeAmount: buf.readBigUInt64LE(105),
    cooldownSeconds: buf.readBigUInt64LE(113),
    totalShares: readU128LE(buf, 121),
    sharePrice: readU128LE(buf, 137),
    commissionWeightSum: readU128LE(buf, 153),
    cumulativeCommissionPerShare: readU128LE(buf, 169),
    lastVaultAmount: buf.readBigUInt64LE(185),
  };
}

export function decodeGuardianPool(buf: Buffer): DecodedGuardianPool | null {
  if (buf.length < GUARDIAN_POOL_MIN_BYTES || !hasDiscriminator(buf, GUARDIAN_POOL_DISC)) {
    return null;
  }
  return {
    totalShares: readU128LE(buf, 104),
    cumulativeCommissionPerShare: readU128LE(buf, 120),
    lastSharePrice: readU128LE(buf, 136),
    accruedCommission: readU128LE(buf, 152),
    commissionBps: buf.readUInt16LE(168),
    bump: buf[170]!,
    active: buf[171] === 1,
    deregisteredSharePrice: readU128LE(buf, 172),
  };
}

export function decodeUserStake(buf: Buffer): DecodedUserStake | null {
  if (buf.length < USER_STAKE_MIN_BYTES || !hasDiscriminator(buf, USER_STAKE_DISC)) {
    return null;
  }
  return {
    bump: buf[8]!,
    shares: readU128LE(buf, 105),
    costBasis: readU128LE(buf, 121),
    cumulativeCommissionBeforeStaking: readU128LE(buf, 137),
    unstakingAmount: buf.readBigUInt64LE(153),
    unstakeTimestamp: buf.readBigInt64LE(161),
  };
}

export function computeUserStakeAmounts(
  stake: DecodedUserStake,
  config: DecodedStakeConfig,
  pool?: DecodedGuardianPool | null
): {
  stakedRaw: bigint;
  unstakingRaw: bigint;
  stakedUi: number;
  unstakingUi: number;
} {
  const grossSharePrice =
    pool && !pool.active && pool.deregisteredSharePrice > 0n
      ? pool.deregisteredSharePrice
      : config.sharePrice;

  const commissionDelta =
    pool && pool.cumulativeCommissionPerShare > stake.cumulativeCommissionBeforeStaking
      ? pool.cumulativeCommissionPerShare - stake.cumulativeCommissionBeforeStaking
      : 0n;

  const netSharePrice =
    grossSharePrice > commissionDelta ? grossSharePrice - commissionDelta : 0n;

  const stakedRaw = (stake.shares * netSharePrice) / SHARE_PRICE_PRECISION;
  const unstakingRaw = stake.unstakingAmount;
  const scale = 10 ** SKR_DECIMALS;

  return {
    stakedRaw,
    unstakingRaw,
    stakedUi: roundSkrUi(Number(stakedRaw) / scale),
    unstakingUi: roundSkrUi(Number(unstakingRaw) / scale),
  };
}

export async function deriveUserStakePda(
  walletAddress: string,
  guardianPoolAddress: string,
  stakeConfigAddress: string = SKR_STAKE_CONFIG_PDA
): Promise<string> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(SKR_STAKING_PROGRAM),
    seeds: [
      textEncoder.encode("user_stake"),
      addressEncoder.encode(address(stakeConfigAddress)),
      addressEncoder.encode(address(walletAddress)),
      addressEncoder.encode(address(guardianPoolAddress)),
    ],
  });
  return String(pda);
}

let cachedPools: { pools: string[]; expiresAt: number } | null = null;

export function resetGuardianPoolCacheForTests(): void {
  cachedPools = null;
}

export async function discoverGuardianPools(
  rpcUrl: string,
  timeoutMs = 3_500
): Promise<string[]> {
  const now = Date.now();
  if (cachedPools && cachedPools.expiresAt > now) {
    return cachedPools.pools;
  }

  const fallback = cachedPools?.pools ?? [...DEFAULT_GUARDIAN_POOLS];
  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getProgramAccounts",
        params: [
          SKR_STAKING_PROGRAM,
          {
            encoding: "base64",
            dataSlice: { offset: 0, length: 0 },
            filters: [{ memcmp: { offset: 0, bytes: GUARDIAN_POOL_DISC_B58 } }],
          },
        ],
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        result?: Array<{ pubkey?: string }>;
      };
      const discovered = (json.result ?? [])
        .map((row) => row.pubkey)
        .filter((pk): pk is string => typeof pk === "string" && pk.length >= 32);
      const merged = Array.from(new Set([...DEFAULT_GUARDIAN_POOLS, ...discovered]));
      cachedPools = { pools: merged, expiresAt: now + GUARDIAN_CACHE_TTL_MS };
      return merged;
    }
  } catch {
    // Public RPCs sometimes rate-limit getProgramAccounts; fall back to known mainnet pools
  }

  cachedPools = { pools: fallback, expiresAt: now + 60_000 };
  return fallback;
}

function decodeBase64Account(
  entry: { data?: [string, string] | string } | null | undefined
): Buffer | null {
  if (!entry?.data) return null;
  const raw = Array.isArray(entry.data) ? entry.data[0] : entry.data;
  if (typeof raw !== "string" || !raw) return null;
  return Buffer.from(raw, "base64");
}

export async function fetchStakedSkrBalance(
  rpcUrl: string,
  walletAddress: string,
  timeoutMs = 4_500
): Promise<StakedSkrSummary> {
  const empty: StakedSkrSummary = {
    stakedBalance: 0,
    unstakingBalance: 0,
    totalStakedBalance: 0,
    guardianCount: 0,
    sharePrice: null,
  };

  try {
    const pools = await discoverGuardianPools(rpcUrl, Math.min(timeoutMs, 3_000));
    const userStakePdas = await Promise.all(
      pools.map((pool) => deriveUserStakePda(walletAddress, pool))
    );

    const allAddresses = [SKR_STAKE_CONFIG_PDA, ...pools, ...userStakePdas];
    const accounts: Array<{ data?: [string, string] | string } | null> = [];

    for (let i = 0; i < allAddresses.length; i += 100) {
      const chunk = allAddresses.slice(i, i + 100);
      const res = await fetch(rpcUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getMultipleAccounts",
          params: [chunk, { encoding: "base64" }],
        }),
      });
      if (!res.ok) return empty;
      const json = (await res.json()) as {
        result?: { value?: Array<{ data?: [string, string] | string } | null> };
      };
      const vals = json.result?.value;
      if (!Array.isArray(vals)) return empty;
      accounts.push(...vals);
    }

    const configBuf = decodeBase64Account(accounts[0]);
    const config = configBuf ? decodeStakeConfig(configBuf) : null;
    if (!config) return empty;

    let totalStakedRaw = 0n;
    let totalUnstakingRaw = 0n;
    let guardianCount = 0;

    for (let i = 0; i < pools.length; i++) {
      const poolBuf = decodeBase64Account(accounts[1 + i]);
      const stakeBuf = decodeBase64Account(accounts[1 + pools.length + i]);
      if (!stakeBuf) continue;
      const stake = decodeUserStake(stakeBuf);
      if (!stake) continue;
      const pool = poolBuf ? decodeGuardianPool(poolBuf) : null;
      const amounts = computeUserStakeAmounts(stake, config, pool);
      if (amounts.stakedRaw > 0n || amounts.unstakingRaw > 0n) {
        guardianCount += 1;
        totalStakedRaw += amounts.stakedRaw;
        totalUnstakingRaw += amounts.unstakingRaw;
      }
    }

    const scale = 10 ** SKR_DECIMALS;
    const stakedBalance = roundSkrUi(Number(totalStakedRaw) / scale);
    const unstakingBalance = roundSkrUi(Number(totalUnstakingRaw) / scale);
    return {
      stakedBalance,
      unstakingBalance,
      totalStakedBalance: roundSkrUi(stakedBalance + unstakingBalance),
      guardianCount,
      sharePrice: Number(config.sharePrice) / Number(SHARE_PRICE_PRECISION),
    };
  } catch {
    return empty;
  }
}
