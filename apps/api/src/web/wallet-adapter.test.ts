import { runInNewContext } from "node:vm";
import { getBase58Decoder } from "@solana/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWalletHub, WalletSubmissionError } from "./wallet-adapter.js";

vi.mock("@solana/kit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@solana/kit")>()),
  verifySignature: vi.fn(async () => true),
}));
const registry = vi.hoisted(() => ({ get: vi.fn(), on: vi.fn() }));
vi.mock("@wallet-standard/app", () => ({ getWallets: () => registry }));
const wc = vi.hoisted(() => ({
  connect: vi.fn(),
  disconnect: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  signTransaction: vi.fn(),
  publicKey: { toBase58: vi.fn() },
}));
vi.mock("@solana/wallet-adapter-walletconnect", () => ({
  WalletConnectWalletAdapter: class {
    constructor() {
      return wc;
    }
  },
}));

const chain = "solana:mainnet";
const method = "solana:signAndSendTransaction";
const base58 = getBase58Decoder();
const signature = new Uint8Array(64).fill(8);
const projectId = "a".repeat(32);
function account(id: number) {
  const publicKey = new Uint8Array(32).fill(id);
  return { publicKey, address: base58.decode(publicKey), chains: [chain], features: [method] };
}
function unsigned(payer = account(1)) {
  return Uint8Array.from([
    1,
    ...new Uint8Array(64),
    128,
    1,
    0,
    1,
    2,
    ...payer.publicKey,
    ...new Uint8Array(32).fill(3),
    ...new Uint8Array(32).fill(5),
    1,
    1,
    0,
    0,
    0,
  ]);
}
function extension(name: string) {
  const accounts = [account(1)];
  const connect = vi.fn(async () => ({ accounts }));
  const disconnect = vi.fn();
  const signAndSendTransaction = vi.fn(async () => [{ signature }]);
  const unsubscribe = vi.fn();
  let fire: (event: { accounts: typeof accounts }) => void;
  const on = vi.fn((_event: string, handler: typeof fire) => {
    fire = handler;
    return unsubscribe;
  });
  const wallet = {
    name,
    chains: [chain],
    accounts,
    features: {
      "standard:events": { on },
      "standard:connect": { connect },
      "standard:disconnect": { disconnect },
      [method]: { signAndSendTransaction, supportedTransactionVersions: [0] },
    },
  };
  return {
    wallet,
    connect,
    disconnect,
    signAndSendTransaction,
    unsubscribe,
    change(next: typeof accounts) {
      wallet.accounts = next;
      fire({ accounts: next });
    },
  };
}

describe("wallet hub", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    registry.get.mockReturnValue([]);
    registry.on.mockReturnValue(vi.fn());
  });
  it("offers only unambiguous supported providers and never falls back", async () => {
    const phantom = extension("Phantom");
    const wrongChain = extension("Backpack");
    wrongChain.wallet.chains = ["solana:devnet"];
    registry.get.mockReturnValue([phantom.wallet, wrongChain.wallet, extension("Unknown").wallet]);
    const hub = createWalletHub("bad-project", vi.fn());
    expect(hub.names()).toEqual(["Phantom", "Unknown"]);
    await expect(hub.connect("Solflare")).rejects.toThrow();
    await expect(hub.connect("WalletConnect")).rejects.toThrow();
    expect(phantom.connect).not.toHaveBeenCalled();
    registry.get.mockReturnValue([phantom.wallet, extension("Phantom").wallet]);
    await expect(hub.connect("Phantom")).rejects.toThrow();
  });
  it.each(["Phantom", "Solflare", "Backpack", "Other Wallet"])(
    "selects only %s with version 0 support",
    async (name) => {
      const choice = extension(name);
      const old = extension("Legacy");
      old.wallet.features[method].supportedTransactionVersions = [];
      registry.get.mockReturnValue([old.wallet, choice.wallet]);
      const hub = createWalletHub("", vi.fn());
      expect(hub.names()).toEqual([name]);
      await hub.connect(name);
      expect(hub.address()).toBe(account(1).address);
      await hub.signAndSend(unsigned());
      expect(choice.signAndSendTransaction).toHaveBeenCalledOnce();
      choice.change([account(2)]);
      expect(hub.address()).toBe(account(2).address);
      await hub.disconnect();
      expect(hub.address()).toBeNull();
      expect(old.connect).not.toHaveBeenCalled();
    },
  );
  it.each(["Phantom", "Solflare", "Backpack"])(
    "detects injected %s without using the shared provider",
    async (name) => {
      const events = new Map<string, () => void>();
      const provider = {
        ["is" + name]: true,
        features: { proprietary: true },
        publicKey: { toBase58: () => account(1).address },
        connect: vi.fn(async () => ({ publicKey: { toBase58: () => account(1).address } })),
        disconnect: vi.fn(),
        signTransaction: vi.fn(),
        on: (event: string, handler: () => void) => events.set(event, handler),
        off: (event: string) => events.delete(event),
      };
      const alien = { ...provider, connect: vi.fn() };
      vi.stubGlobal("window", {
        solana: alien,
        [name.toLowerCase()]: name === "Solflare" ? provider : { solana: provider },
      });
      try {
        const hub = createWalletHub("", vi.fn());
        expect(hub.names()).toEqual([name]);
        await hub.connect(name);
        expect(hub.address()).toBe(account(1).address);
        expect(provider.signTransaction).not.toHaveBeenCalled();
        expect(alien.connect).not.toHaveBeenCalled();
        provider.publicKey = { toBase58: () => account(2).address };
        events.get("accountChanged")!();
        expect(hub.address()).toBe(account(2).address);
        events.get("disconnect")!();
        expect(hub.address()).toBeNull();
        expect(events.size).toBe(0);
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );
  it("prefers a registered wallet, never tries injected after rejection", async () => {
    const p = extension("Backpack");
    p.connect.mockRejectedValueOnce(Error("Rejected"));
    const other = {
      isBackpack: true,
      connect: vi.fn(),
      disconnect: vi.fn(),
      signTransaction: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
    };
    vi.stubGlobal("window", { backpack: other });
    try {
      registry.get.mockReturnValue([p.wallet]);
      const hub = createWalletHub("", vi.fn());
      expect(hub.names()).toEqual(["Backpack"]);
      await expect(hub.connect("Backpack")).rejects.toThrow("Rejected");
      expect(other.connect).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("handles mixed-chain accounts and drops wallets that lose v0 support", async () => {
    const choice = extension("Backpack");
    choice.wallet.accounts.unshift({ ...account(2), chains: ["solana:devnet"] });
    registry.get.mockReturnValue([choice.wallet]);
    const hub = createWalletHub("", vi.fn());
    await hub.connect("Backpack");
    expect(hub.address()).toBe(account(1).address);
    choice.wallet.features[method].supportedTransactionVersions = [];
    choice.change([account(1)]);
    expect(hub.address()).toBeNull();
  });
  it("keeps receipts from another browser realm", async () => {
    const choice = extension("Solflare");
    registry.get.mockReturnValue([choice.wallet]);
    const hub = createWalletHub("", vi.fn());
    await hub.connect("Solflare");
    choice.signAndSendTransaction.mockResolvedValueOnce([
      { signature: runInNewContext("new Uint8Array(64).fill(8)") },
    ]);
    await expect(hub.signAndSend(unsigned())).resolves.toBe(base58.decode(signature));
  });
  it("prevents a cancelled connection from disconnecting a retry", async () => {
    const choice = extension("Backpack");
    registry.get.mockReturnValue([choice.wallet]);
    let resolve!: () => void;
    const wait = new Promise<void>((r) => {
      resolve = r;
    });
    choice.connect.mockImplementationOnce(async () => {
      await wait;
      return { accounts: choice.wallet.accounts };
    });
    const hub = createWalletHub("", vi.fn());
    const first = hub.connect("Backpack");
    await hub.disconnect();
    await expect(hub.connect("Backpack")).rejects.toThrow("pending");
    resolve();
    await expect(first).rejects.toThrow("cancelled");
    expect(choice.disconnect).toHaveBeenCalledOnce();
    await hub.connect("Backpack");
    expect(hub.address()).toBe(account(1).address);
    expect(choice.connect).toHaveBeenCalledTimes(2);
  });
  it("uses the chosen account and mainnet only on explicit approval", async () => {
    const phantom = extension("Phantom");
    registry.get.mockReturnValue([phantom.wallet]);
    const hub = createWalletHub("", vi.fn());
    await hub.connect("Phantom");
    expect(hub.address()).toBe(account(1).address);
    await expect(hub.signAndSend(unsigned(account(2)))).rejects.toThrow();
    await expect(hub.signAndSend(new Uint8Array([1]))).rejects.toThrow();
    expect(phantom.signAndSendTransaction).not.toHaveBeenCalled();
    await expect(hub.signAndSend(unsigned())).resolves.toBe(base58.decode(signature));
    expect(phantom.signAndSendTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        account: phantom.wallet.accounts[0],
        chain,
        transaction: unsigned(),
      }),
    );
    phantom.signAndSendTransaction.mockResolvedValueOnce([{ signature: new Uint8Array(5) }]);
    await expect(hub.signAndSend(unsigned())).rejects.toThrow();
  });
  it("drops malformed accounts and cleans up when changing providers", async () => {
    const phantom = extension("Phantom");
    const solflare = extension("Solflare");
    registry.get.mockReturnValue([phantom.wallet, solflare.wallet]);
    const changed = vi.fn();
    const hub = createWalletHub("", changed);
    await hub.connect("Phantom");
    changed.mockClear();
    phantom.change([account(2)]);
    expect(changed).toHaveBeenCalled();
    expect(hub.address()).toBe(account(2).address);
    await hub.connect("Solflare");
    expect(phantom.disconnect).toHaveBeenCalledOnce();
    expect(phantom.unsubscribe).toHaveBeenCalledOnce();
    phantom.change([]);
    expect(hub.address()).toBe(account(1).address);
    solflare.change([{ ...account(1), address: account(2).address }]);
    expect(hub.address()).toBeNull();
    expect(solflare.unsubscribe).toHaveBeenCalledOnce();
    await expect(hub.signAndSend(unsigned())).rejects.toThrow();
  });
  it("rejects account mismatches and late connection results after disconnect", async () => {
    const backpack = extension("Backpack");
    registry.get.mockReturnValue([backpack.wallet]);
    const hub = createWalletHub("", vi.fn());
    backpack.connect.mockResolvedValueOnce({ accounts: [account(2)] });
    await expect(hub.connect("Backpack")).rejects.toThrow();
    expect(hub.address()).toBeNull();
    const pending = hub.connect("Backpack");
    await hub.disconnect();
    await expect(pending).rejects.toThrow();
    expect(hub.address()).toBeNull();
  });
  it("never resubmits after wallet rejection or an account switch during signing", async () => {
    const phantom = extension("Phantom");
    const signed = unsigned();
    signed.set(signature, 1);
    const signer = vi.fn(async () => [{ signedTransaction: signed }]);
    Object.assign(phantom.wallet.features, {
      "solana:signTransaction": { signTransaction: signer, supportedTransactionVersions: [0] },
    });
    phantom.wallet.accounts[0].features.push("solana:signTransaction");
    registry.get.mockReturnValue([phantom.wallet]);
    const hub = createWalletHub("", vi.fn());
    await hub.connect("Phantom");
    phantom.signAndSendTransaction.mockRejectedValueOnce(new Error("Rejected"));
    await expect(hub.signAndSend(unsigned())).rejects.toThrow("Rejected");
    expect(signer).not.toHaveBeenCalled();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    try {
      const first = { ...account(1), features: ["solana:signTransaction"] };
      phantom.change([first]);
      const pending = hub.signAndSend(unsigned());
      phantom.change([account(2)]);
      phantom.change([first]);
      await expect(pending).rejects.toThrow("Wallet changed");
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("disconnects on extension removal", async () => {
    const backpack = extension("Backpack");
    registry.get.mockReturnValue([backpack.wallet]);
    const hub = createWalletHub("", vi.fn());
    await hub.connect("Backpack");
    registry.get.mockReturnValue([]);
    registry.on.mock.calls.find(([event]) => event === "unregister")![1](backpack.wallet);
    expect(hub.address()).toBeNull();
    expect(backpack.unsubscribe).toHaveBeenCalledOnce();
  });
  it("loads WalletConnect on request, validates signatures and removes listeners", async () => {
    vi.stubGlobal("location", { origin: "https://fairmark.trade" });
    try {
      wc.publicKey.toBase58.mockReturnValue(account(1).address);
      const hub = createWalletHub(projectId, vi.fn());
      expect(hub.names()).toEqual(["WalletConnect"]);
      expect(wc.connect).not.toHaveBeenCalled();
      await hub.connect("WalletConnect");
      expect(wc.signTransaction).not.toHaveBeenCalled();
      const fetch = vi.fn();
      vi.stubGlobal("fetch", fetch);
      wc.signTransaction.mockResolvedValueOnce({ serialize: () => unsigned(account(2)) });
      await expect(hub.signAndSend(unsigned())).rejects.toThrow();
      expect(fetch).not.toHaveBeenCalled();
      const signed = unsigned();
      signed.set(signature, 1);
      wc.signTransaction.mockResolvedValue({ serialize: () => signed });
      fetch.mockRejectedValueOnce(new Error("network lost"));
      await expect(hub.signAndSend(unsigned())).rejects.toEqual(
        expect.objectContaining({
          signature: base58.decode(signature),
          constructor: WalletSubmissionError,
        }),
      );
      fetch.mockResolvedValueOnce(Response.json({ result: base58.decode(signature) }));
      await expect(hub.signAndSend(unsigned())).resolves.toBe(base58.decode(signature));
      expect(fetch).toHaveBeenCalledWith(
        "https://api.mainnet-beta.solana.com",
        expect.objectContaining({ method: "POST" }),
      );
      await hub.disconnect();
      expect(wc.disconnect).toHaveBeenCalledOnce();
      expect(wc.off).toHaveBeenCalledWith("disconnect", expect.any(Function));
      expect(hub.address()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
