import { describe, expect, it } from 'vitest'
import type { RwaReconciliationResponse } from '@/lib/api'
import { buildShareProofText } from '@/lib/share-proof'

describe('buildShareProofText', () => {
  it('formats consensus mark, best Solana mint, savings, traps, and CoinGecko attribution', () => {
    const sample = {
      id: 'nvidia',
      symbol: 'NVDA',
      name: 'Nvidia',
      reconciliation: {
        consensusMarkUsd: 134.05,
        healthyVenueCount: 69,
        trapVenueCount: 6,
        bestSolanaMint: {
          symbol: 'NVDAX',
          issuerName: 'Backed',
          priceUsd: 133.88,
          bpsVsConsensus: -12.7,
        },
      },
    } as unknown as RwaReconciliationResponse

    const text = buildShareProofText({ data: sample, savingsPer100: 27.63 })
    expect(text).toContain('$NVDA Global Consensus: $134.05 (69 venues)')
    expect(text).toContain('Best Solana Mint: NVDAX (Backed) at $133.88 (-12.7 bps)')
    expect(text).toContain('Est. Savings vs Worst Mint: $27.63 per $100')
    expect(text).toContain('Fake-OI Traps Excluded: 6')
    expect(text).toContain('Data by @coingecko_api')
    expect(text).toContain('https://fairmark.chainsona.dev')
  })
})
