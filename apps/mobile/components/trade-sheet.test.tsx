import { fireEvent, render } from '@testing-library/react-native'
import { describe, expect, it, vi } from 'vitest'
import { TradeSheet, type SwapPreset } from '@/components/trade-sheet'
import type { PreflightResult, RankedSolanaMint } from '@/lib/api'

vi.mock('expo-web-browser', () => ({
  openBrowserAsync: vi.fn(),
}))

const presets: SwapPreset[] = [{ label: '$50 USDC', notionalUsd: 50, payMint: 'usdc', rawAmount: '50000000' }]

const bestMint: RankedSolanaMint = {
  tokenId: 'nvda-xstocks',
  symbol: 'NVDAX',
  name: 'Nvidia xStock',
  issuerId: 'xstocks',
  issuerName: 'xStocks',
  solanaMint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
  chainCount: 1,
  priceUsd: 133.79,
  bpsVsConsensus: -6.0,
  estimatedSlippageBps: 2,
  netEdgeBps: -4,
  liquidityUsd: 4_000_000,
  volume24hUsd: 18_930_000,
  topPoolDex: 'Raydium',
  topPoolName: 'NVDAX/USDC',
  symbolCollision: false,
  verdict: 'BEST_MINT',
  verdictLabel: 'Best Mint',
  priceSource: 'coingecko',
}

const expensiveMint: RankedSolanaMint = {
  ...bestMint,
  tokenId: 'nvda-sec',
  symbol: 'NVDA',
  issuerName: 'Securitize',
  solanaMint: '6yqHep7MVPCsF3111111111111111111111111111111',
  priceUsd: 138.81,
  bpsVsConsensus: 369.0,
  verdict: 'THIN_DEPTH',
}

describe('TradeSheet', () => {
  it('shows overpriced guardrail and 1-tap switch button when thin mint is selected', async () => {
    const onSwitchToBestMint = vi.fn()
    const screen = await render(
      <TradeSheet
        visible
        onClose={vi.fn()}
        symbol="NVDA"
        clusterLabel="Mainnet"
        isDevnet={false}
        onToggleCluster={vi.fn()}
        activeMint={expensiveMint}
        bestMint={bestMint}
        worstMintBps={369.0}
        presets={presets}
        selectedPresetIdx={0}
        slippageBps={100}
        quoteLoading={false}
        txStage="idle"
        txError={null}
        lastTxSig={null}
        onSwitchToBestMint={onSwitchToBestMint}
        onSelectPreset={vi.fn()}
        onCycleSlippage={vi.fn()}
        onConnect={vi.fn()}
        onJupiterSwap={vi.fn()}
        onAttest={vi.fn()}
        onDevnetAirdrop={vi.fn()}
        getExplorerUrl={(p) => `https://explorer.solana.com/${p}`}
      />,
    )

    expect(screen.getByText('OVERPRICED / THIN MINT GUARDRAIL')).toBeTruthy()
    expect(screen.queryByText('Est. Savings vs Worst Mint')).toBeNull()
    const switchBtn = screen.getByText('Switch to #1 NVDAX (-6.0 bps)')
    await fireEvent.press(switchBtn)
    expect(onSwitchToBestMint).toHaveBeenCalledTimes(1)
  })

  it('displays positive dollar savings, token safety summary, and FairMark computed-label disclosure', async () => {
    const securedBest: RankedSolanaMint = {
      ...bestMint,
      security: {
        gtScore: 88.4,
        mintAuthorityActive: false,
        freezeAuthorityActive: true,
        holdersCount: 9500,
        top10HolderPct: 30,
        imageUrl: null,
      },
    }
    const screen = await render(
      <TradeSheet
        visible
        onClose={vi.fn()}
        symbol="NVDA"
        clusterLabel="Mainnet"
        isDevnet={false}
        onToggleCluster={vi.fn()}
        activeMint={securedBest}
        bestMint={securedBest}
        worstMintBps={369.0}
        presets={presets}
        selectedPresetIdx={0}
        slippageBps={100}
        quoteLoading={false}
        txStage="idle"
        txError={null}
        lastTxSig={null}
        onSwitchToBestMint={vi.fn()}
        onSelectPreset={vi.fn()}
        onCycleSlippage={vi.fn()}
        onConnect={vi.fn()}
        onJupiterSwap={vi.fn()}
        onAttest={vi.fn()}
        onDevnetAirdrop={vi.fn()}
        getExplorerUrl={(p) => `https://explorer.solana.com/${p}`}
      />,
    )

    expect(screen.queryByText('OVERPRICED / THIN MINT GUARDRAIL')).toBeNull()
    expect(screen.getByText('YOU PAY')).toBeTruthy()
    expect(screen.getByText('EST. RECEIVE')).toBeTruthy()
    expect(screen.getByText('≈ 0.3737 NVDAX')).toBeTruthy()
    expect(screen.getByText('Est. Savings vs Worst Mint')).toBeTruthy()
    expect(screen.getByText('+$1.88')).toBeTruthy()
    expect(screen.getByText('Token Safety')).toBeTruthy()
    expect(screen.getByText('GT 88 · Freeze auth · Mint revoked')).toBeTruthy()
    expect(
      screen.getByText('Data by Coingecko API · Mint rankings, savings & guardrails computed by FairMark.'),
    ).toBeTruthy()
  })

  it('shows the size-aware preflight verdict and hides the row without one', async () => {
    const preflight: PreflightResult = {
      sizeUsd: 50,
      decision: 'WARN',
      recommended: {
        symbol: 'NVDAX',
        solanaMint: bestMint.solanaMint,
        issuerName: 'xStocks',
        priceUsd: 133.79,
        bpsVsConsensus: 62,
        slippageBps: 1,
        netEdgeBps: -63,
        liquidityUsd: 4_000_000,
        impactPctOfLiquidity: 0,
        decision: 'WARN',
        reasons: ['Costs 63 bps above global consensus'],
      },
      alternatives: [],
      consensusMarkUsd: 133.2,
      summary: '$50 NVDAX',
    }
    const props = {
      onClose: vi.fn(),
      symbol: 'NVDA',
      clusterLabel: 'Mainnet',
      isDevnet: false,
      onToggleCluster: vi.fn(),
      activeMint: bestMint,
      bestMint,
      worstMintBps: 369.0,
      presets,
      selectedPresetIdx: 0,
      slippageBps: 100,
      quoteLoading: false,
      txStage: 'idle' as const,
      txError: null,
      lastTxSig: null,
      onSwitchToBestMint: vi.fn(),
      onSelectPreset: vi.fn(),
      onCycleSlippage: vi.fn(),
      onConnect: vi.fn(),
      onJupiterSwap: vi.fn(),
      onAttest: vi.fn(),
      onDevnetAirdrop: vi.fn(),
      getExplorerUrl: (p: string) => `https://explorer.solana.com/${p}`,
    }

    const withVerdict = await render(<TradeSheet {...props} visible preflight={preflight} />)
    expect(withVerdict.getByText('Preflight $50')).toBeTruthy()
    expect(withVerdict.getByText('WARN · Costs 63 bps above global consensus')).toBeTruthy()

    const withoutVerdict = await render(<TradeSheet {...props} visible preflight={null} />)
    expect(withoutVerdict.queryByText('Preflight $50')).toBeNull()
  })
})
