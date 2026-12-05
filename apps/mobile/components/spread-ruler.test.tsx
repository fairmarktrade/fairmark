import { render } from '@testing-library/react-native'
import { describe, expect, it } from 'vitest'
import { SpreadRuler } from '@/components/spread-ruler'
import type { RankedSolanaMint } from '@/lib/api'

const mints: RankedSolanaMint[] = [
  {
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
  },
  {
    tokenId: 'nvda-sec',
    symbol: 'NVDA',
    name: 'Nvidia Securitize',
    issuerId: 'securitize',
    issuerName: 'Securitize',
    solanaMint: '6yqHep7MVPCsF3111111111111111111111111111111',
    chainCount: 1,
    priceUsd: 138.81,
    bpsVsConsensus: 369.0,
    estimatedSlippageBps: 80,
    netEdgeBps: 449,
    liquidityUsd: null,
    volume24hUsd: null,
    topPoolDex: null,
    topPoolName: null,
    symbolCollision: true,
    verdict: 'THIN_DEPTH',
    verdictLabel: 'Thin Depth',
    priceSource: 'coingecko',
  },
]

describe('SpreadRuler', () => {
  it('renders consensus mark along with best and worst Solana mint legend markers', async () => {
    const screen = await render(
      <SpreadRuler consensusMarkUsd={133.87} minVenueUsd={132.4} maxVenueUsd={136.8} solanaMints={mints} />,
    )

    expect(screen.getByText('PRICE SPECTRUM')).toBeTruthy()
    expect(screen.getByText('Mark $133.87')).toBeTruthy()
    expect(screen.getByText('NVDAX -6.0 bps')).toBeTruthy()
    expect(screen.getByText('NVDA +369.0 bps')).toBeTruthy()
  })
})
