import { afterEach, describe, it, expect, vi } from "vitest";
import { CoinGeckoClient } from "./coingecko.js";
import { loadTradingMarket } from "./trading-market.js";
const mint = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
const row = {
  market: "A",
  symbol: "NVDA",
  price: 100,
  open_interest: 50000,
  last_traded_at: Math.floor(Date.now() / 1000) - 3,
};
function fixture() {
  const cg = new CoinGeckoClient({ trading: true, apiKey: "" });
  vi.spyOn(cg, "getRwaList").mockResolvedValue([
    { id: "nvidia", symbol: "nvda", name: "Nvidia", asset_type: "stock" },
  ]);
  vi.spyOn(cg, "getRwaDetail").mockResolvedValue({
    id: "nvidia",
    symbol: "nvda",
    name: "Nvidia",
    asset_type: "stock",
    tokenized_market_data: { current_price: 50 },
    tokens: [{ id: "test", symbol: "nvda", name: "Nvidia", platforms: { solana: mint } }],
  });
  vi.spyOn(cg, "getRwaChart").mockResolvedValue([]);
  vi.spyOn(cg, "getRwaDerivatives").mockResolvedValue([
    row,
    { ...row, market: "B" },
    { ...row, market: "C", last_traded_at: 0 },
  ]);
  vi.spyOn(cg, "getTradingPool").mockResolvedValue(null);
  return cg;
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("trading market inputs", () => {
  it("uses only independent recent qualifying prints and never substitutes an aggregate for a missing pool", async () => {
    const cg = fixture();
    expect(await loadTradingMarket(cg, "nvidia")).toMatchObject({
      mark: 100,
      venues: 2,
      listings: [{ mint, pool: null }],
    });
    vi.mocked(cg.getRwaDerivatives).mockResolvedValue([
      row,
      row,
      { ...row, market: "B", open_interest: 4 },
    ]);
    expect(await loadTradingMarket(cg, "nvidia")).toMatchObject({ mark: null, venues: 1 });
  });
  it("includes a pinned mint beyond the first six within the same call budget", async () => {
    const cg = fixture();
    const detail = await cg.getRwaDetail("nvidia");
    const tokens = Array.from("1234567", (digit) => ({
      ...detail.tokens![0],
      platforms: { solana: digit + mint.slice(1) },
    }));
    vi.mocked(cg.getRwaDetail).mockResolvedValue({ ...detail, tokens });
    const pin = tokens[6].platforms.solana;
    const book = await loadTradingMarket(cg, "nvidia", pin);
    expect(book?.listings[0].mint).toBe(pin);
    expect(book?.otherMints).toHaveLength(1);
    expect(cg.getTradingPool).toHaveBeenCalledTimes(6);
  });
  it("rejects unknown markets before fanout", async () => {
    const cg = fixture();
    expect(await loadTradingMarket(cg, "absent")).toBeNull();
    expect(cg.getRwaDetail).not.toHaveBeenCalled();
  });
  it("does not reuse a past trading snapshot on provider failure", async () => {
    vi.useFakeTimers();
    const cg = new CoinGeckoClient({ trading: true, apiKey: "" });
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json([row]))
      .mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetch);
    expect(await cg.getRwaDerivatives("nvidia")).toHaveLength(1);
    vi.advanceTimersByTime(60_000);
    await expect(cg.getRwaDerivatives("nvidia")).rejects.toThrow("offline");
  });
});
