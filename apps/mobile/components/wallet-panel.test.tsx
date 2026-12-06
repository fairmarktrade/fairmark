import { fireEvent, render } from '@testing-library/react-native'
import { createSolanaDevnet, createSolanaMainnet } from '@wallet-ui/react-native-kit'
import { Pressable, Text } from 'react-native'
import { describe, expect, it, vi } from 'vitest'
import { WalletPanel } from '@/components/wallet-panel'

vi.mock('expo-web-browser', () => ({
  openBrowserAsync: vi.fn(),
}))

vi.mock('@solana-mobile/seeker-connect-react-native', () => ({
  SeekerConnectButton: ({ onPress }: { onPress?: () => void }) => (
    <Pressable onPress={onPress}>
      <Text>Connect with Seeker</Text>
    </Pressable>
  ),
}))

const mainnet = createSolanaMainnet({ url: 'https://api.mainnet-beta.solana.com' })
const devnet = createSolanaDevnet({ url: 'https://api.devnet.solana.com' })

describe('WalletPanel', () => {
  it('toggles Privacy Mode to mask portfolio holdings and expands Network & Advanced drawer', async () => {
    const onSelectNetwork = vi.fn()
    const screen = await render(
      <WalletPanel
        account={{ address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' as never, label: 'Seeker' }}
        shortAddr="7xKX…gAsU"
        walletData={{
          wallet: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
          identity: {
            address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
            skrDomain: 'soona.skr',
            hasSgt: true,
            skrBalance: 42.5,
          },
          coingeckoMode: 'analyst_pro',
          available: true,
          balances: [
            {
              tokenAddress: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
              symbol: 'NVDAX',
              name: 'Nvidia xStock',
              network: 'solana',
              balance: 10,
              priceUsd: 133.8,
              valueUsd: 1338,
              imageUrl: 'https://coin-images.coingecko.com/nvdax.png',
              unrealizedPnlUsd: 142.2,
              unrealizedPnlPct: 11.8,
            },
          ],
          totalValueUsd: 1338,
          totalUnrealizedPnlUsd: 142.2,
          attribution: 'Data by Coingecko API',
        }}
        walletLoading={false}
        walletConnectBusy={false}
        networks={[mainnet, devnet]}
        selectedNetwork={mainnet}
        attestations={[]}
        apiUrlInput="https://fairmark.chainsona.dev"
        onConnect={vi.fn()}
        onDisconnect={vi.fn()}
        onSelectNetwork={onSelectNetwork}
        onChangeApiUrl={vi.fn()}
        onSaveApiUrl={vi.fn()}
        getExplorerUrl={(p) => `https://explorer.solana.com/${p}`}
      />,
    )

    expect(screen.getByText('soona.skr')).toBeTruthy()
    expect(screen.getByText('SGT VERIFIED SEEKER')).toBeTruthy()
    expect(screen.getAllByText('$1,338.00').length).toBeGreaterThan(0)
    expect(screen.getByText('Unrealized PnL +$142.20')).toBeTruthy()
    expect(screen.getByText('+$142.20 (+11.8%)')).toBeTruthy()

    await fireEvent.press(screen.getByText('Hide'))
    expect(screen.queryByText('$1,338.00')).toBeNull()
    expect(screen.queryByText('+$142.20 (+11.8%)')).toBeNull()
    expect(screen.getAllByText('••••••').length).toBeGreaterThan(0)

    await fireEvent.press(screen.getByText('Open ▾'))
    await fireEvent.press(screen.getByText('Devnet'))
    expect(onSelectNetwork).toHaveBeenCalledWith(devnet)
  })

  it('hides unknown unpriced tokens and displays hidden item count', async () => {
    const screen = await render(
      <WalletPanel
        account={{ address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' as never, label: 'Seeker' }}
        shortAddr="7xKX…gAsU"
        walletData={{
          wallet: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
          identity: {
            address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
            skrDomain: null,
            hasSgt: true,
            skrBalance: 0,
          },
          coingeckoMode: 'analyst_pro',
          available: true,
          balances: [
            {
              tokenAddress: '11111111111111111111111111111111',
              symbol: 'SOL',
              name: 'Solana',
              network: 'solana',
              balance: 0.029,
              priceUsd: 56.55,
              valueUsd: 1.64,
            },
            {
              tokenAddress: 'HyU5k4ZKMkLNnbuZDAGvwxTXbxubAcdJNYcotAre2fBL',
              symbol: '?',
              name: '?',
              network: 'solana',
              balance: 1,
              priceUsd: null,
              valueUsd: null,
            },
          ],
          totalValueUsd: 1.64,
          hiddenTokenCount: 2,
          attribution: 'Data by Coingecko API',
        }}
        walletLoading={false}
        walletConnectBusy={false}
        networks={[mainnet, devnet]}
        selectedNetwork={mainnet}
        attestations={[]}
        apiUrlInput="https://fairmark.chainsona.dev"
        onConnect={vi.fn()}
        onDisconnect={vi.fn()}
        onSelectNetwork={vi.fn()}
        onChangeApiUrl={vi.fn()}
        onSaveApiUrl={vi.fn()}
        getExplorerUrl={(p) => `https://explorer.solana.com/${p}`}
      />,
    )

    expect(screen.getAllByText('SOL').length).toBeGreaterThan(0)
    expect(screen.getByText('Solana')).toBeTruthy()
    expect(screen.getByText('0.029')).toBeTruthy()
    expect(screen.queryByText('?')).toBeNull()
    expect(screen.getByText('3 unverified or NFT items hidden')).toBeTruthy()
  })

  it('displays staked SKR badge and Seeker (Staked) holding row with privacy masking', async () => {
    const screen = await render(
      <WalletPanel
        account={{ address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' as never, label: 'Seeker' }}
        shortAddr="7xKX…gAsU"
        walletData={{
          wallet: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
          identity: {
            address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
            skrDomain: null,
            hasSgt: true,
            skrBalance: 11029.32,
            skrLiquidBalance: 0,
            skrStakedBalance: 11029.32,
            skrUnstakingBalance: 0,
          },
          coingeckoMode: 'analyst_pro',
          available: true,
          balances: [
            {
              tokenAddress: 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3:staked',
              symbol: 'SKR',
              name: 'Seeker (Staked)',
              network: 'solana',
              balance: 11029.32,
              priceUsd: 0.0078,
              valueUsd: 86.03,
            },
          ],
          totalValueUsd: 86.03,
          attribution: 'Data by Coingecko API',
        }}
        walletLoading={false}
        walletConnectBusy={false}
        networks={[mainnet, devnet]}
        selectedNetwork={mainnet}
        attestations={[]}
        apiUrlInput="https://fairmark.chainsona.dev"
        onConnect={vi.fn()}
        onDisconnect={vi.fn()}
        onSelectNetwork={vi.fn()}
        onChangeApiUrl={vi.fn()}
        onSaveApiUrl={vi.fn()}
        getExplorerUrl={(p) => `https://explorer.solana.com/${p}`}
      />,
    )

    expect(screen.getByText('SKR 11,029.32 · STAKED')).toBeTruthy()
    expect(screen.getByText('Seeker (Staked)')).toBeTruthy()
    expect(screen.getAllByText('$86.03').length).toBeGreaterThan(0)

    await fireEvent.press(screen.getByText('Hide'))
    expect(screen.getByText('SKR •••••• · STAKED')).toBeTruthy()
    expect(screen.queryByText('11,029.32')).toBeNull()
  })
})
