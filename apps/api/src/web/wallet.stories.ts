import { renderTerminal } from "./shell.js";
import { portfolioView, walletChoices } from "./wallet-view.js";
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

function picker(names: string[], install?: string) {
  const doc = new DOMParser().parseFromString(renderTerminal(), "text/html");
  const panel = doc.querySelector("dialog#wallet-panel") as HTMLDialogElement;
  panel.dataset.view = "connect";
  panel.querySelector("#wallet-title")!.textContent = "Connect wallet";
  panel.querySelector("#wallet-body")!.innerHTML = walletChoices(names, undefined, install);
  panel.open = true;
  return panel;
}
export const AvailableWallets = {
  render: () => picker(["Phantom", "Solflare", "Backpack", "WalletConnect", "Other Wallet"]),
};
export const NoWallet = { render: () => picker([]) };
export const InstallWallet = { render: () => picker([], "backpack") };
export const PartialInstall = { render: () => picker(["Phantom", "Solflare", "Jupiter"]) };
export const WaitingForWallet = {
  render: () => {
    const panel = picker(["Phantom", "Solflare", "Jupiter"]);
    panel.querySelector("[data-connect]")!.setAttribute("aria-busy", "true");
    panel
      .querySelectorAll<HTMLButtonElement>("#wallet-body button")
      .forEach((button) => (button.disabled = true));
    return panel;
  },
};
