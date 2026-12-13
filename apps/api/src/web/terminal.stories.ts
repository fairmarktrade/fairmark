import { receipt, comparisonRows, marketRows, pending, errorView } from "./views.js";
import { renderTermsBody } from "../lib/terms.js";
import { LANDING_CSS } from "../lib/landing-styles.js";
import { renderTerminal } from "./shell.js";
import { sample } from "./sample.js";
import "./terminal.css";

export default { title: "Terminal/Order check" };
const frame = (body: string) => '<section class="pane padded">' + body + "</section>";
export const AuthorityWarning = { render: () => frame(receipt(sample())) };
export const Loading = { render: () => frame(pending("Checking Solana pools")) };
export const EmptyWatchlist = { render: () => frame(marketRows([], [], "")) };
export const ProviderUnavailable = {
  render: () => frame(errorView("Market inputs unavailable. Retry shortly.")),
};
export const MixedLiquidity = { render: () => frame(comparisonRows(sample())) };
export const CostLimit = { render: () => frame(receipt(sample(90000))) };

function shellPreview(dense: boolean) {
  const page = new DOMParser().parseFromString(renderTerminal(), "text/html").body;
  const snapshot = sample();
  page.querySelector("#instrument")!.textContent = "NVDA · Nvidia";
  page.querySelector("#plot")!.innerHTML = pending("Loading price history");
  page.querySelector("#markets")!.innerHTML = marketRows([], [], "");
  page.querySelector("#result")!.innerHTML = dense
    ? receipt(snapshot)
    : errorView("Market inputs unavailable. Retry shortly.");
  page.querySelector("#rows")!.innerHTML = dense
    ? comparisonRows(snapshot).repeat(5)
    : errorView("No current comparison.");
  page.querySelector("noscript")?.remove();
  return '<div class="terminal-shell">' + page.innerHTML + "</div>";
}
export const ShortPageFooter = {
  parameters: { layout: "fullscreen" },
  render: () => shellPreview(false),
};
export const LongPageFooter = {
  parameters: { layout: "fullscreen" },
  render: () => shellPreview(true),
};

export const ServiceTerms = {
  parameters: { layout: "fullscreen" },
  render: () => `<style>${LANDING_CSS}</style>${renderTermsBody()}`,
};
