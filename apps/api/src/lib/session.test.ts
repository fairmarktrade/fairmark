import { describe, expect, it } from "vitest";
import { getMarketSessionStatus } from "./session.js";

describe("getMarketSessionStatus countdown transitions", () => {
  it("computes Weekend Gap countdown to Sun 21:00 ET", () => {
    // Sat Dec 5, 2026 19:00:00 EST (UTC-5) = Sun Dec 6, 2026 00:00:00Z
    const sat = new Date("2026-12-06T00:00:00Z");
    const status = getMarketSessionStatus(sat);
    expect(status.phase).toBe("WEEKEND_GAP");
    expect(status.nextTransitionLabel).toBe("23/5 opens");
    // 26 hours until Sun 21:00 EST (Mon Dec 7 02:00:00Z)
    expect(status.nextTransitionIso).toBe("2026-12-07T02:00:00.000Z");
  });

  it("computes US Cash Open countdown to 16:00 ET close", () => {
    // Mon Dec 7, 2026 10:00:00 EST = 15:00:00Z
    const mon = new Date("2026-12-07T15:00:00Z");
    const status = getMarketSessionStatus(mon);
    expect(status.phase).toBe("US_REGULAR");
    expect(status.nextTransitionLabel).toBe("Cash closes");
    expect(status.nextTransitionIso).toBe("2026-12-07T21:00:00.000Z");
  });

  it("computes 23/5 Daily Pause countdown to 21:00 ET resume", () => {
    // Mon Dec 7, 2026 20:15:00 EST = Tue Dec 8 01:15:00Z
    const pause = new Date("2026-12-08T01:15:00Z");
    const status = getMarketSessionStatus(pause);
    expect(status.phase).toBe("DAILY_PAUSE");
    expect(status.nextTransitionLabel).toBe("23/5 resumes");
    expect(status.nextTransitionIso).toBe("2026-12-08T02:00:00.000Z");
  });
});
