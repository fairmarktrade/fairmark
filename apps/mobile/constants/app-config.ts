import { DappIdentity } from '@solana-mobile/seeker-connect-react-native'
import { createSolanaDevnet, createSolanaMainnet, SolanaCluster } from '@wallet-ui/react-native-kit'

const MAINNET_RPC = process.env.EXPO_PUBLIC_SOLANA_MAINNET_RPC || 'https://api.mainnet-beta.solana.com'
const DEVNET_RPC = process.env.EXPO_PUBLIC_SOLANA_DEVNET_RPC || 'https://api.devnet.solana.com'

export const DEFAULT_API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://fairmark.chainsona.dev').replace(
  /\/$/,
  '',
)

export class AppConfig {
  // HTTPS URI required by Solana Mobile Wallet Adapter / Seeker Connect spec
  static identity: DappIdentity = {
    name: 'FairMark',
    uri: 'https://fairmark.app',
  }

  // Mainnet first for live Seeker Seed Vault swaps; Devnet for Fake Wallet judge testing
  static networks: SolanaCluster[] = [
    createSolanaMainnet({ url: MAINNET_RPC }),
    createSolanaDevnet({ url: DEVNET_RPC }),
  ]
}
