// Only these public names and fixed destinations can reach the picker.
const installs = [
  ["Phantom", "https://phantom.com/download"],
  ["Solflare", "https://www.solflare.com/download/"],
  ["Backpack", "https://backpack.app/download"],
  [
    "Jupiter",
    "https://chromewebstore.google.com/detail/jupiter-wallet/iledlaeogohbilgbfhmbgkgmpplbfboh",
  ],
] as const;

export function walletInstall(value?: string) {
  const key = value?.trim().toLowerCase();
  return installs.find(([name]) => name.toLowerCase() === key);
}
