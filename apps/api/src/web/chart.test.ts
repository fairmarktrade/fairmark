import { describe, expect, it } from "vitest";
import { renderChart } from "./chart.js";

const hour = 60 * 60 * 1000;
const start = Date.UTC(2026, 11, 10, 12);

describe("renderChart", () => {
  it("plots supplied UTC observations with axes, date labels, and an in-range mark", () => {
    const points: [number, number][] = [
      [start, 91.25],
      [start + hour, 93.5],
      [start + 2 * hour, 92.1],
    ];
    const html = renderChart(points, 1, 92);

    expect(html).toContain('class="fm-chart"');
    expect(html).toContain("12:00 UTC · $91.25");
    expect(html).toContain("14:00 UTC · $92.10");
    expect(html).toContain("fm-chart__area");
    expect(html).toContain("fm-chart__grid");
    expect(html).toContain("fm-chart__axis-label");
    expect(html).toContain("fm-chart__reference");
    expect(html).toContain("$92.00");
  });

  it("limits the visible series to the requested lookback from the latest observation", () => {
    const points: [number, number][] = [
      [start, 111],
      [start + hour * 48, 222],
      [start + hour * 72, 333],
    ];
    expect(renderChart(points, 1, null)).not.toContain("$111.00");
    expect(renderChart(points, 1, null)).toContain("$222.00");
    expect(renderChart(points, 3, null)).toContain("$111.00");
  });
  it("makes an explicit, accessible empty state instead of inventing a series", () => {
    const html = renderChart([], 7, null);

    expect(html).toContain("fm-chart__empty");
    expect(html).toContain("No price history available");
    expect(html).not.toContain("fm-chart__area");
    expect(html).not.toContain("fm-chart__point");
  });

  it("keeps a flat series drawable and omits a mark outside observed prices", () => {
    const html = renderChart(
      [
        [start, 42],
        [start + hour, 42],
      ],
      1,
      45,
    );

    expect(html).toContain('d="M 2 ');
    expect(html).toContain("fm-chart__line");
    expect(html).not.toContain("fm-chart__reference");
    expect(html).toContain("$42.00");
  });

  it("drops malformed observations without manufacturing replacement points", () => {
    const html = renderChart(
      [
        [start, 10],
        [Number.NaN, 11],
        [start + hour, Number.POSITIVE_INFINITY],
      ],
      3,
      null,
    );

    expect(html).toContain("12:00 UTC · $10.00");
    expect(html.match(/class="fm-chart__point"/g)).toHaveLength(1);
  });

  it("formats live-size NVDA and gold prices as valid USD labels", () => {
    const nvda = renderChart(
      [
        [start, 181.34],
        [start + hour, 182.67],
      ],
      1,
      182.12,
    );
    const gold = renderChart(
      [
        [start, 2345.12],
        [start + hour, 2350.65],
      ],
      1,
      2348.04,
    );

    expect(nvda).toContain("$182.12");
    expect(gold).toContain("$2,348.04");
  });
});
