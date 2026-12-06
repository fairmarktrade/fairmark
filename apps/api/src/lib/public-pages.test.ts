import { describe, expect, it } from "vitest";
import { renderLandingHtml, renderPrivacyHtml, renderTermsHtml } from "./public-pages.js";

describe("public HTML pages", () => {
  it("renders landing page with CoinGecko attribution, session status, and legal links", () => {
    const html = renderLandingHtml({
      coingeckoMode: "analyst_pro",
      session: {
        phase: "WEEKEND_GAP",
        label: "Weekend Gap",
        detail: "Wall St closed",
        tradFiOpen: false,
        solanaAlwaysOpen: true,
        etTimeLabel: "Sat 23:00 ET",
        nextTransitionIso: "2026-12-07T02:00:00.000Z",
        nextTransitionLabel: "23/5 opens",
      },
    });
    expect(html).toContain("FAIRMARK");
    expect(html).toContain("analyst_pro");
    expect(html).toContain("Weekend Gap");
    expect(html).toContain("Data by Coingecko API");
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
  });

  it("renders non-custodial Privacy Policy and Terms of Use pages", () => {
    const privacy = renderPrivacyHtml();
    expect(privacy).toContain("Privacy Policy");
    expect(privacy).toContain("com.fairmark.seeker");
    expect(privacy).toContain("never creates, requests, transmits, or stores private keys");
    expect(privacy).toContain("Data by Coingecko API");

    const terms = renderTermsHtml();
    expect(terms).toContain("Terms of Use");
    expect(terms).toContain("Not Financial Advice");
    expect(terms).toContain("All Rights Reserved");
    expect(terms).toContain("Data by Coingecko API");
  });
});
