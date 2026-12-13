import { checkOrder } from "../lib/order.js";
import type { Snapshot } from "./state.js";

// Deterministic fixtures for Storybook and Vitest only.
export function sample(sizeUsd = 1000): Snapshot {
  const security = {
    freezeAuthorityActive: true,
    mintAuthorityActive: false,
    gtScore: null,
    holdersCount: null,
    top10HolderPct: null,
    imageUrl: null,
  };
  const pool = {
    priceUsd: 100,
    liquidityUsd: 1_000_000,
    address: "pool",
    dex: "raydium",
    name: "NVDAx / USDC",
  };
  const book: Snapshot["book"] = {
    id: "nvidia",
    symbol: "NVDA",
    name: "Nvidia",
    type: "stock",
    mark: 100,
    venues: 8,
    prints: [],
    excluded: 2,
    flags: [],
    image: null,
    change: 1.04,
    sparkline: [],
    summaryAt: null,
    volume: 1500000,
    totalMints: 2,
    otherMints: [],
    session: {
      phase: "WEEKEND_GAP",
      label: "Weekend gap",
      detail: "Weekend",
      tradFiOpen: false,
      solanaAlwaysOpen: true,
      etTimeLabel: "Sat 12:00 ET",
      nextTransitionIso: "",
      nextTransitionLabel: "",
    },
    listings: [
      {
        symbol: "NVDAX",
        issuer: "xStocks",
        mint: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
        collision: false,
        pool,
        security,
      },
      {
        symbol: "NVDA",
        issuer: "Backpack Securities",
        mint: "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv",
        collision: true,
        pool: { ...pool, priceUsd: 20 },
        security: null,
      },
    ],
  };
  return {
    ...checkOrder(book, { market: "nvidia", side: "buy", sizeUsd, feeBps: 10, limitBps: 100 }),
    book,
    checkedAt: "2026-12-13T10:00:00Z",
  };
}
