import { receipt, comparisonRows, marketRows, pending, errorView } from "./views.js";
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
