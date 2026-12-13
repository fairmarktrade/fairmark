export type ChartPoint = [timestamp: number, price: number];

const VIEW_WIDTH = 100;
const VIEW_HEIGHT = 100;
const PLOT = { left: 2, right: 81, top: 9, bottom: 77 };

type Point = { time: number; price: number; x: number; y: number };

function finitePoints(points: ChartPoint[]): ChartPoint[] {
  return points
    .filter(([time, price]) => Number.isFinite(time) && Number.isFinite(price))
    .map(([time, price]): ChartPoint => [time, price])
    .sort(([left], [right]) => left - right);
}

function number(value: number): string {
  return Number(value.toFixed(3)).toString();
}

function price(value: number): string {
  const maximumFractionDigits = Math.abs(value) >= 1 ? 2 : 4;
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits })}`;
}

const clockFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  hour: "numeric",
  minute: "2-digit",
  hourCycle: "h23",
});
const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
});
function date(time: number, days: number): string {
  return (days <= 1 ? clockFormat : dayFormat).format(time);
}

function path(points: Point[]): string {
  return points
    .map((point, index) => `${index ? "L" : "M"} ${number(point.x)} ${number(point.y)}`)
    .join(" ");
}

function gridLabels(min: number, max: number): { value: number; y: number }[] {
  return [0, 0.5, 1].map((step) => ({
    value: max - (max - min) * step,
    y: PLOT.top + (PLOT.bottom - PLOT.top) * step,
  }));
}

/**
 * Renders the chart shell. Call bindChart after placing the returned markup in the DOM.
 */
export function renderChart(input: ChartPoint[], days: number, mark: number | null): string {
  const series = finitePoints(input);
  const safeDays = Math.max(1, Math.round(days) || 1);
  const cutoff = (series.at(-1)?.[0] ?? 0) - safeDays * 86400000;
  const points = series.filter(([ts]) => ts >= cutoff);
  const label = `${safeDays}-day aggregate USD history`;

  if (!points.length) {
    return `<section class="fm-chart fm-chart--empty" aria-label="${label}">
      <div class="fm-chart__empty" role="status">
        <span class="fm-chart__empty-mark" aria-hidden="true">∿</span>
        <p>No price history available</p>
        <small>Waiting for a priced observation.</small>
      </div>
    </section>`;
  }

  const values = points.map(([, value]) => value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin;
  const padding = spread ? spread * 0.12 : Math.max(Math.abs(rawMax) * 0.05, 1);
  const min = rawMin - padding;
  const max = rawMax + padding;
  const timeStart = points[0][0];
  const timeEnd = points.at(-1)?.[0] ?? timeStart;
  const duration = Math.max(timeEnd - timeStart, 1);
  const drawable = points.map(([time, value]) => ({
    time,
    price: value,
    x: PLOT.left + ((time - timeStart) / duration) * (PLOT.right - PLOT.left),
    y: PLOT.bottom - ((value - min) / (max - min)) * (PLOT.bottom - PLOT.top),
  }));
  const line = path(drawable);
  const area = `${line} L ${number(drawable.at(-1)?.x ?? PLOT.left)} ${PLOT.bottom} L ${number(
    drawable[0].x,
  )} ${PLOT.bottom} Z`;
  const markInRange =
    typeof mark === "number" && Number.isFinite(mark) && mark >= rawMin && mark <= rawMax;
  const markY = markInRange
    ? PLOT.bottom - ((mark! - min) / (max - min)) * (PLOT.bottom - PLOT.top)
    : 0;
  const labels = gridLabels(min, max);
  const dates = [0, 0.5, 1].map((ratio) =>
    date(timeStart + (timeEnd - timeStart) * ratio, safeDays),
  );
  const encoded = drawable
    .map(
      ({ time, price: value, x, y }) =>
        `${number(x)}|${number(y)}|${date(time, 7)} · ${date(time, 1)} UTC · ${price(value)}`,
    )
    .join(";");
  const latest = drawable.at(-1)!;
  const axisLabels = labels
    .map(
      ({ value, y }) =>
        `<span class="fm-chart__axis-label" data-top="${number(y)}">${price(value)}</span>`,
    )
    .join("");
  const dateLabels = dates
    .map(
      (value, index) =>
        `<span class="fm-chart__date fm-chart__date--${index}" aria-hidden="true">${value}</span>`,
    )
    .join("");

  return `<section class="fm-chart" aria-label="${label}">
    <output class="fm-chart__readout" aria-live="polite">${date(latest.time, 7)} · ${date(latest.time, 1)} UTC · ${price(latest.price)}</output>
    <div class="fm-chart__canvas">
    <svg class="fm-chart__svg" viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" preserveAspectRatio="none" role="img" tabindex="0"
      aria-label="${label}. Use left and right arrow keys to inspect observations." data-days="${safeDays}" data-points="${encoded}">
      <defs>
        <linearGradient id="fm-chart-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#D4FF00" stop-opacity=".25" />
          <stop offset="100%" stop-color="#D4FF00" stop-opacity="0" />
        </linearGradient>
      </defs>
      <g class="fm-chart__grid" aria-hidden="true">
        ${labels
          .map(
            ({ y }) =>
              `<line x1="${PLOT.left}" x2="${PLOT.right}" y1="${number(y)}" y2="${number(y)}" />`,
          )
          .join("")}
      </g>
      ${
        markInRange
          ? `<g class="fm-chart__reference" aria-hidden="true">
          <line x1="${PLOT.left}" x2="${PLOT.right}" y1="${number(markY)}" y2="${number(markY)}" />
        </g>`
          : ""
      }
      <path class="fm-chart__area" d="${area}" />
      <path class="fm-chart__line" d="${line}" />
      <circle class="fm-chart__point"
        cx="${number(latest.x)}" cy="${number(latest.y)}" r="0.001" />
      <g class="fm-chart__crosshair" aria-hidden="true" visibility="hidden">
        <line class="fm-chart__crosshair-line" x1="0" x2="0" y1="${PLOT.top}" y2="${PLOT.bottom}" />
        <circle class="fm-chart__crosshair-dot" cx="0" cy="0" r="0.001" />
      </g>
    </svg>
      ${axisLabels}
      ${markInRange ? `<span class="fm-chart__reference-label" data-top="${number(markY)}">M ${price(mark!)}</span>` : ""}
      ${dateLabels}
    </div>
  </section>`;
}

type BoundHost = HTMLElement & { __fmChartAbort?: AbortController };

/** Adds pointer and keyboard inspection to a host produced by renderChart. */
export function bindChart(host: HTMLElement): void {
  host
    .querySelectorAll<HTMLElement>("[data-top]")
    .forEach((el) => (el.style.top = el.dataset.top + "%"));
  const svg = host.querySelector<SVGSVGElement>(".fm-chart__svg");
  const readout = host.querySelector<HTMLOutputElement>(".fm-chart__readout");
  const crosshair = host.querySelector<SVGGElement>(".fm-chart__crosshair");
  const crosshairLine = host.querySelector<SVGLineElement>(".fm-chart__crosshair-line");
  const crosshairDot = host.querySelector<SVGCircleElement>(".fm-chart__crosshair-dot");
  if (!svg || !readout || !crosshair || !crosshairLine || !crosshairDot) return;

  const mark = host.querySelector<HTMLElement>(".fm-chart__reference-label");
  if (mark)
    host.querySelectorAll<HTMLElement>(".fm-chart__axis-label").forEach((el) => {
      el.hidden = Math.abs(Number(el.dataset.top) - Number(mark.dataset.top)) < 9;
    });
  const points = (svg.dataset.points ?? "")
    .split(";")
    .map((item) => item.split("|"))
    .map(([x, y, label]) => ({ x: Number(x), y: Number(y), label }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.label);
  if (!points.length) return;

  const boundHost = host as BoundHost;
  boundHost.__fmChartAbort?.abort();
  const abort = new AbortController();
  boundHost.__fmChartAbort = abort;
  let selected = points.length - 1;

  const show = (index: number) => {
    selected = Math.max(0, Math.min(points.length - 1, index));
    const point = points[selected];
    crosshair.removeAttribute("visibility");
    crosshairLine.setAttribute("x1", number(point.x));
    crosshairLine.setAttribute("x2", number(point.x));
    crosshairDot.setAttribute("cx", number(point.x));
    crosshairDot.setAttribute("cy", number(point.y));
    readout.value = point.label;
  };
  const closest = (x: number) =>
    points.reduce(
      (best, point, index) => (Math.abs(point.x - x) < Math.abs(points[best].x - x) ? index : best),
      0,
    );

  svg.addEventListener(
    "pointermove",
    (event) => {
      const bounds = svg.getBoundingClientRect();
      if (!bounds.width) return;
      show(closest(((event.clientX - bounds.left) / bounds.width) * VIEW_WIDTH));
    },
    { signal: abort.signal },
  );
  svg.addEventListener("pointerleave", () => crosshair.setAttribute("visibility", "hidden"), {
    signal: abort.signal,
  });
  svg.addEventListener("focus", () => show(selected), { signal: abort.signal });
  svg.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "ArrowLeft") show(selected - 1);
      else if (event.key === "ArrowRight") show(selected + 1);
      else if (event.key === "Home") show(0);
      else if (event.key === "End") show(points.length - 1);
      else return;
      event.preventDefault();
    },
    { signal: abort.signal },
  );
}
