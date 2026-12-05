import { fireEvent, render } from '@testing-library/react-native'
import { describe, expect, it, vi } from 'vitest'
import { MintCard } from '@/components/mint-card'
import type { RankedSolanaMint } from '@/lib/api'

const bestMint: RankedSolanaMint = {
  tokenId: 'nvidia-ondo',
  symbol: 'NVDAON',
  name: 'NVIDIA (Ondo Tokenized)',
  issuerId: 'ondo-finance',
  issuerName: 'Ondo Finance',
  solanaMint: 'G9tt98aYSznRk7jWsfuz9FnTdokxS6Brohdo9hSmjTRB',
  chainCount: 2,
  priceUsd: 133.76,
  bpsVsConsensus: 15,
  estimatedSlippageBps: 3,
  netEdgeBps: 18,
  liquidityUsd: 1_900_000,
  volume24hUsd: 4_250_000,
  topPoolDex: 'Raydium CLMM',
  topPoolName: 'NVDAON / USDC',
  symbolCollision: false,
  verdict: 'BEST_MINT',
  verdictLabel: 'Best Mint',
  priceSource: 'coingecko_onchain',
}

describe('MintCard', () => {
  it('renders BEST MINT rank, pool liquidity, and triggers selection', async () => {
    const onSelect = vi.fn()
    const screen = await render(<MintCard mint={bestMint} rank={1} selected onSelect={onSelect} />)

    expect(screen.getByText('#1')).toBeTruthy()
    expect(screen.getByText('NVDAON')).toBeTruthy()
    expect(screen.getByText('BEST MINT')).toBeTruthy()
    expect(screen.getByText('+15.0 bps')).toBeTruthy()
    expect(screen.getByText('Pool $1.90M')).toBeTruthy()

    await fireEvent.press(screen.getByText('NVDAON'))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('flags colliding ticker symbols and thin depth verdicts', async () => {
    const thinMint: RankedSolanaMint = {
      ...bestMint,
      symbol: 'NVDA',
      issuerName: 'Securitize',
      liquidityUsd: null,
      volume24hUsd: null,
      bpsVsConsensus: 393,
      verdict: 'THIN_DEPTH',
      symbolCollision: true,
    }

    const screen = await render(<MintCard mint={thinMint} rank={4} selected={false} onSelect={vi.fn()} />)

    expect(screen.getByText('THIN / EXPENSIVE')).toBeTruthy()
    expect(screen.getByText('Securitize · Colliding ticker')).toBeTruthy()
    expect(screen.getByText('No 24h DEX vol')).toBeTruthy()
  })
})
