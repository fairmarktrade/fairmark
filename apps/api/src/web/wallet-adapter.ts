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

function supported(wallet: Wallet): wallet is Extension {
  const features = wallet.features as Extension["features"];
  return Boolean(
    wallet.chains?.includes(chain) &&
    typeof features?.["standard:connect"]?.connect === "function" &&
    typeof features["standard:events"]?.on === "function" &&
    (typeof features[send]?.signAndSendTransaction === "function" ||
      typeof features[sign]?.signTransaction === "function"),
  );
}

function validAccount(wallet: Extension, account?: WalletAccount) {
  return account &&
    account.chains?.includes(chain) &&
    account.publicKey instanceof Uint8Array &&
    account.publicKey.length === 32 &&
    base58.decode(account.publicKey) === account.address &&
    ((account.features?.includes(send) && wallet.features[send]) ||
      (account.features?.includes(sign) && wallet.features[sign]))
    ? account
    : null;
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
  if (!(bytes instanceof Uint8Array) || bytes.length !== 64 || !bytes.some(Boolean))
    throw new Error("Invalid wallet signature. Check wallet activity before retrying.");
  return base58.decode(bytes);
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
  const readAccount = () => (supported(wallet) ? validAccount(wallet, wallet.accounts[0]) : null);
  const disconnect = async () => {
    await wallet.features["standard:disconnect"]?.disconnect();
  };
  const initial = validAccount(wallet, accounts?.[0]);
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
        sender?.supportedTransactionVersions.includes(version)
      ) {
        const results = await sender.signAndSendTransaction(input);
        if (results.length !== 1) throw new Error("Expected one wallet signature.");
        return signatureString(results[0].signature);
      }
      const signer = wallet.features[sign];
      if (
        !account.features.includes(sign) ||
        !signer?.supportedTransactionVersions.includes(version)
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

  function find(name: string) {
    if (!extensions.includes(name)) return;
    const matches = registry.get().filter((wallet) => wallet.name === name);
    if (matches.length === 1 && supported(matches[0])) return matches[0];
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
    if (!next || (session.wallet && find(session.wallet.name) !== session.wallet)) {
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
    names: () => [...extensions.filter(find), ...(mobile ? ["WalletConnect"] : [])],
    address: () => selected,
    async connect(name: string) {
      const wallet = find(name);
      if (!wallet && !(name === "WalletConnect" && mobile)) throw new Error("Wallet unavailable.");
      const attempt = ++generation;
      const previous = clear();
      if (previous) await previous.disconnect();
      if (generation !== attempt) throw new Error("Connection cancelled.");
      const session = wallet ? await connectExtension(wallet) : await connectMobile(projectId);
      try {
        if (generation !== attempt || (wallet && find(name) !== wallet))
          throw new Error("Connection cancelled.");
        selected = address(session.read() ?? "");
        active = session;
        unsubscribe = session.watch(() => refresh(session));
      } catch (error) {
        if (active === session) clear();
        if (!wallet || active?.wallet !== wallet) await session.disconnect();
        throw error;
      }
      changed();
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
