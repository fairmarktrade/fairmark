import "./chart.css";
import type { Meta, StoryObj } from "@storybook/html-vite";
import { bindChart, renderChart, type ChartPoint } from "./chart.js";

type ChartArgs = { points: ChartPoint[]; days: number; mark: number | null };

const start = Date.UTC(2026, 11, 6, 14);
const full: ChartPoint[] = Array.from({ length: 36 }, (_, index) => {
  const trend = index * 0.14;
  const wave = Math.sin(index * 0.64) * 1.65 + Math.cos(index * 0.21) * 0.7;
  return [start + index * 4 * 60 * 60 * 1000, 86.4 + trend + wave];
});

const meta = {
  title: "FairMark/Terminal/Aggregate chart",
  parameters: { layout: "padded", backgrounds: { default: "terminal" } },
  decorators: [
    (story) => {
      const frame = document.createElement("div");
      frame.style.cssText = "max-width:950px;min-width:280px;background:#101114;padding:16px;";
      frame.append(story());
      return frame;
    },
  ],
  render: ({ points, days, mark }) => {
    const host = document.createElement("div");
    host.innerHTML = renderChart(points, days, mark);
    bindChart(host);
    return host;
  },
} satisfies Meta<ChartArgs>;

export default meta;
type Story = StoryObj<ChartArgs>;

export const Full: Story = { args: { points: full, days: 7, mark: 88.75 } };

export const Empty: Story = { args: { points: [], days: 7, mark: null } };

export const Flat: Story = {
  args: {
    points: [
      [start, 42],
      [start + 8 * 60 * 60 * 1000, 42],
      [start + 16 * 60 * 60 * 1000, 42],
    ],
    days: 1,
    mark: 42,
  },
};
