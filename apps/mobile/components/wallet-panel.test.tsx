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
        apiUrlInput="https://fairmark.maikers.com"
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
})
