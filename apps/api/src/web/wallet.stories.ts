import { portfolioView } from "./wallet-view.js";
import "./terminal.css";
import "./wallet.css";
export default { title: "Terminal/Portfolio" };
const sample = {
  available: true,
  totalValueUsd: 1240,
  totalRealizedPnlUsd: null,
  totalUnrealizedPnlUsd: 25.73,
  hiddenTokenCount: 2,
  balances: [
    {
      symbol: "USDC",
      name: "USD Coin",
      tokenAddress: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      valueUsd: 1240,
      priceUsd: 1,
      balance: 1240,
      network: "solana",
    },
  ],
};
export const Funded = {
  render: () => '<section class="pane padded wallet">' + portfolioView(sample) + "</section>",
};
export const ProviderOutage = { render: () => portfolioView({ ...sample, available: false }) };
