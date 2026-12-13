import {
  address,
  getBase58Decoder,
  getBase64Decoder,
  getCompiledTransactionMessageDecoder,
  getPublicKeyFromAddress,
  getTransactionDecoder,
  signatureBytes,
  verifySignature,
} from "@solana/kit";
import type {
  SolanaSignAndSendTransactionFeature,
  SolanaSignTransactionFeature,
} from "@solana/wallet-standard-features";
import { getWallets } from "@wallet-standard/app";
import type { Wallet, WalletAccount, WalletWithFeatures } from "@wallet-standard/base";
import type {
  StandardConnectFeature,
  StandardDisconnectFeature,
  StandardEventsFeature,
} from "@wallet-standard/features";

const chain = "solana:mainnet";
const send = "solana:signAndSendTransaction";
const sign = "solana:signTransaction";
const extensions = ["Phantom", "Solflare", "Backpack"];
const base58 = getBase58Decoder();
type Extension = WalletWithFeatures<
  StandardConnectFeature &
    StandardEventsFeature &
    Partial<
      StandardDisconnectFeature & SolanaSignAndSendTransactionFeature & SolanaSignTransactionFeature
    >
>;

function supportsV0(features: Extension["features"], account?: WalletAccount) {
  const canSend = features[send],
    canSign = features[sign];
  return Boolean(
    ((!account || account.features?.includes(send)) &&
      typeof canSend?.signAndSendTransaction === "function" &&
      canSend.supportedTransactionVersions?.includes(0)) ||
    ((!account || account.features?.includes(sign)) &&
      typeof canSign?.signTransaction === "function" &&
      canSign.supportedTransactionVersions?.includes(0)),
  );
}
function supported(wallet: Wallet): wallet is Extension {
  const features = wallet.features as Extension["features"];
  return Boolean(
    wallet.chains?.includes(chain) &&
    typeof features?.["standard:connect"]?.connect === "function" &&
    typeof features["standard:events"]?.on === "function" &&
    supportsV0(features),
  );
}
function validAccount(wallet: Extension, accounts: readonly WalletAccount[]) {
  return (
    accounts?.find(
      (a) =>
        a?.chains?.includes(chain) &&
        ArrayBuffer.isView(a.publicKey) &&
        a.publicKey.byteLength === 32 &&
        base58.decode(Uint8Array.from(a.publicKey)) === a.address &&
        supportsV0(wallet.features, a),
    ) ?? null
  );
}

type ProviderKey = { toBase58(): string };
type Injected = {
  publicKey?: ProviderKey | null;
  isPhantom?: boolean;
  isBackpack?: boolean;
  isSolflare?: boolean;
  connect(): Promise<{ publicKey?: ProviderKey } | void>;
  disconnect(): Promise<void>;
  signTransaction(
    tx: import("@solana/web3.js").VersionedTransaction,
  ): Promise<{ serialize(): Uint8Array }>;
  on(event: string, listener: () => void): void;
  off?(event: string, listener: () => void): void;
  removeListener?(event: string, listener: () => void): void;
};
function injected(name: string): Injected | undefined {
  if (typeof window === "undefined") return;
  // Never use window.solana. Multiple extensions can replace that alias.
  const w = window as Window & {
    phantom?: { solana?: Injected };
    solflare?: Injected;
    backpack?: Injected & { solana?: Injected };
  };
  const candidate =
    name === "Phantom"
      ? w.phantom?.solana
      : name === "Solflare"
        ? w.solflare
        : name === "Backpack"
          ? (w.backpack?.solana ?? w.backpack)
          : undefined;
  if (!candidate) return;
  const branded =
    name === "Phantom"
      ? candidate.isPhantom
      : name === "Solflare"
        ? candidate.isSolflare
        : candidate.isBackpack || w.backpack?.isBackpack;
  if (
    branded &&
    typeof candidate.connect === "function" &&
    typeof candidate.disconnect === "function" &&
    typeof candidate.signTransaction === "function" &&
    typeof candidate.on === "function" &&
    typeof (candidate.off ?? candidate.removeListener) === "function"
  )
    return candidate;
}
async function connectInjected(name: string, provider: Injected): Promise<Session> {
  const result = await provider.connect();
  const read = () =>
    injected(name) === provider ? (provider.publicKey?.toBase58() ?? null) : null;
  let disconnected = false;
  if (!read() || (result?.publicKey && result.publicKey.toBase58() !== read())) {
    await provider.disconnect();
    throw Error("Wallet account unavailable.");
  }
  return {
    read: () => (disconnected ? null : read()),
    watch(change) {
      const end = () => {
        disconnected = true;
        change();
      };
      provider.on("disconnect", end);
      provider.on("accountChanged", change);
      return () => {
        const off = provider.off ?? provider.removeListener!;
        off.call(provider, "disconnect", end);
        off.call(provider, "accountChanged", change);
      };
    },
    disconnect: () => provider.disconnect(),
    async submit(raw, payer, _version, current) {
      const { VersionedTransaction } = await import("@solana/web3.js");
      if (!current()) throw Error("Wallet or order changed.");
      const signed = await provider.signTransaction(VersionedTransaction.deserialize(raw.slice()));
      return broadcast(raw, Uint8Array.from(signed.serialize()), payer, current);
    },
  };
}
function checkTransaction(raw: Uint8Array, payer: string) {
  if (!(raw instanceof Uint8Array) || raw.length > 1232 || raw[0] !== 1)
    throw new Error("Invalid swap transaction.");
  const tx = getTransactionDecoder().decode(raw);
  const message = getCompiledTransactionMessageDecoder().decode(tx.messageBytes);
  if (
    message.version === 1 ||
    message.header.numSignerAccounts !== 1 ||
    message.staticAccounts[0] !== payer ||
    tx.signatures[address(payer)] !== null ||
    !message.instructions.length
  )
    throw new Error("Expected an unsigned swap for the connected wallet.");
  return message.version;
}

function signatureString(bytes: Uint8Array) {
  if (
    !ArrayBuffer.isView(bytes) ||
    bytes.byteLength !== 64 ||
    bytes.length !== 64 ||
    !bytes.some(Boolean)
  )
    throw new Error("Invalid wallet signature. Check wallet activity before retrying.");
  return base58.decode(Uint8Array.from(bytes));
}

export class WalletSubmissionError extends Error {
  constructor(readonly signature: string) {
    super("Submission status unknown. Check the signature before retrying.");
  }
}

async function broadcast(
  raw: Uint8Array,
  signed: Uint8Array,
  payer: string,
  current: () => boolean,
) {
  // A single-signature transaction starts with a count byte and a 64-byte signature.
  if (
    !(signed instanceof Uint8Array) ||
    signed.length !== raw.length ||
    signed[0] !== 1 ||
    !signed.subarray(65).every((byte, i) => byte === raw[i + 65])
  )
    throw new Error("The wallet changed the transaction.");
  const bytes = signed.slice(1, 65);
  const signature = signatureString(bytes);
  const key = await getPublicKeyFromAddress(address(payer));
  if (!(await verifySignature(key, signatureBytes(bytes), raw.subarray(65))))
    throw new Error("Invalid transaction signature.");
  if (!current()) throw new Error("Wallet changed before submission.");
  let result;
  try {
    const response = await fetch("https://api.mainnet-beta.solana.com", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "sendTransaction",
        params: [getBase64Decoder().decode(signed), { encoding: "base64", skipPreflight: false }],
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error();
    result = await response.json();
  } catch {
    throw new WalletSubmissionError(signature);
  }
  if (result?.error) throw new Error("Solana RPC rejected this transaction.");
  if (result?.result !== signature) throw new WalletSubmissionError(signature);
  return signature;
}

interface Session {
  wallet?: Extension;
  read: () => string | null;
  watch: (change: () => void) => () => void;
  disconnect: () => Promise<void>;
  submit: (
    raw: Uint8Array,
    payer: string,
    version: 0 | "legacy",
    current: () => boolean,
  ) => Promise<string>;
}

async function connectExtension(wallet: Extension): Promise<Session> {
  const { accounts } = await wallet.features["standard:connect"].connect();
  const readAccount = () => (supported(wallet) ? validAccount(wallet, wallet.accounts) : null);
  const disconnect = async () => {
    await wallet.features["standard:disconnect"]?.disconnect();
  };
  const initial = validAccount(wallet, accounts);
  if (!initial || initial.address !== readAccount()?.address) {
    await disconnect();
    throw new Error("Wallet returned an invalid mainnet account.");
  }
  return {
    wallet,
    read: () => readAccount()?.address ?? null,
    watch: (change) => wallet.features["standard:events"].on("change", change),
    disconnect,
    async submit(raw, payer, version, current) {
      const account = readAccount();
      if (account?.address !== payer) throw new Error("Wallet account changed.");
      const input = { account, chain, transaction: raw.slice() } as const;
      const sender = wallet.features[send];
      if (
        account.features.includes(send) &&
        typeof sender?.signAndSendTransaction === "function" &&
        sender.supportedTransactionVersions?.includes(version)
      ) {
        const results = await sender.signAndSendTransaction(input);
        if (results.length !== 1) throw new Error("Expected one wallet signature.");
        return signatureString(results[0].signature);
      }
      const signer = wallet.features[sign];
      if (
        !account.features.includes(sign) ||
        typeof signer?.signTransaction !== "function" ||
        !signer.supportedTransactionVersions?.includes(version)
      )
        throw new Error("Wallet cannot sign this transaction version.");
      const results = await signer.signTransaction(input);
      if (results.length !== 1) throw new Error("Expected one signed transaction.");
      return broadcast(raw, Uint8Array.from(results[0].signedTransaction), payer, current);
    },
  };
}

async function connectMobile(projectId: string): Promise<Session> {
  const [{ WalletConnectWalletAdapter }, { WalletAdapterNetwork }, { VersionedTransaction }] =
    await Promise.all([
      import("@solana/wallet-adapter-walletconnect"),
      import("@solana/wallet-adapter-base"),
      import("@solana/web3.js"),
    ]);
  const adapter = new WalletConnectWalletAdapter({
    network: WalletAdapterNetwork.Mainnet,
    options: {
      projectId,
      metadata: {
        name: "FairMark",
        description: "Solana trading terminal",
        url: location.origin,
        icons: [location.origin + "/assets/favicon.png"],
      },
    },
  });
  await adapter.connect();
  return {
    read: () => adapter.publicKey?.toBase58() ?? null,
    watch(change) {
      adapter.on("connect", change);
      adapter.on("disconnect", change);
      return () => {
        adapter.off("connect", change);
        adapter.off("disconnect", change);
      };
    },
    disconnect: () => adapter.disconnect(),
    async submit(raw, payer, _version, current) {
      // The adapter negotiates solana_signTransaction, not solana_signAndSendTransaction.
      const signed = await adapter.signTransaction(VersionedTransaction.deserialize(raw.slice()));
      return broadcast(raw, Uint8Array.from(signed.serialize()), payer, current);
    },
  };
}

export function createWalletHub(projectId: string, changed: () => void) {
  const registry = getWallets();
  const mobile = /^[a-f0-9]{32}$/i.test(projectId);
  let generation = 0;
  let active: Session | null = null;
  let selected: string | null = null;
  let unsubscribe: (() => void) | undefined;
  let signing = false;

  // A cancelled extension prompt can still resolve and disconnect its session.
  const pending = new Set<string>();
  function find(name: string) {
    if (
      !name ||
      name.trim() !== name ||
      name.length > 80 ||
      /[\p{Cc}\p{Cf}]/u.test(name) ||
      name === "WalletConnect"
    )
      return;
    const matches = registry.get().filter((wallet) => wallet.name === name);
    if (matches.length === 1 && supported(matches[0]))
      return { kind: "standard" as const, provider: matches[0] };
    if (!matches.length) {
      const provider = injected(name);
      if (provider) return { kind: "injected" as const, provider };
    }
  }

  function clear() {
    const previous = active;
    active = null;
    selected = null;
    unsubscribe?.();
    unsubscribe = undefined;
    if (previous) changed();
    return previous;
  }

  function refresh(session: Session) {
    if (session !== active) return;
    const next = session.read();
    if (!next || (session.wallet && find(session.wallet.name)?.provider !== session.wallet)) {
      clear();
      return;
    }
    try {
      if (next !== selected) generation++;
      selected = address(next);
    } catch {
      clear();
      return;
    }
    changed();
  }

  const registryChanged = () => {
    if (active?.wallet) refresh(active);
    else changed();
  };
  const offRegister = registry.on("register", registryChanged);
  const offUnregister = registry.on("unregister", registryChanged);

  async function disconnect() {
    generation++;
    await clear()?.disconnect();
  }

  return {
    names: () =>
      [...new Set<string>([...extensions, ...registry.get().map((w) => w.name)])]
        .filter((name) => typeof name === "string" && find(name))
        .concat(mobile ? ["WalletConnect"] : []),
    icon(name: string) {
      const choice = find(name);
      return choice?.kind === "standard" ? choice.provider.icon : undefined;
    },
    address: () => selected,
    async connect(name: string) {
      const wallet = find(name);
      if (!wallet && !(name === "WalletConnect" && mobile)) throw new Error("Wallet unavailable.");
      if (pending.has(name)) throw new Error("Wallet connection pending.");
      pending.add(name);
      try {
        const attempt = ++generation;
        const previous = clear();
        if (previous) await previous.disconnect();
        if (generation !== attempt) throw new Error("Connection cancelled.");
        const session = !wallet
          ? await connectMobile(projectId)
          : wallet.kind === "standard"
            ? await connectExtension(wallet.provider)
            : await connectInjected(name, wallet.provider);
        try {
          if (generation !== attempt || (wallet && find(name)?.provider !== wallet.provider))
            throw new Error("Connection cancelled.");
          selected = address(session.read() ?? "");
          active = session;
          unsubscribe = session.watch(() => refresh(session));
        } catch (error) {
          if (active === session) clear();
          await session.disconnect();
          throw error;
        }
        changed();
      } finally {
        pending.delete(name);
      }
    },
    disconnect,
    async dispose() {
      offRegister();
      offUnregister();
      await disconnect();
    },
    async signAndSend(raw: Uint8Array, valid: () => boolean = () => true) {
      const session = active;
      const payer = selected;
      const approval = generation;
      const current = () =>
        valid() &&
        generation === approval &&
        active === session &&
        selected === payer &&
        session?.read() === payer;
      if (!session || !payer || !current()) throw new Error("Reconnect your wallet.");
      if (signing) throw new Error("A wallet request is already in progress.");
      const transaction = Uint8Array.from(raw);
      const version = checkTransaction(transaction, payer);
      signing = true;
      try {
        return await session.submit(transaction, payer, version, current);
      } finally {
        signing = false;
      }
    },
  };
}
