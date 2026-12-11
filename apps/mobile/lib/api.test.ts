import { describe, expect, it } from 'vitest'
import { computeSavingsUsd, describePreflight, formatBps, formatUsd, type PreflightResult } from './api'

describe('FairMark mobile formatters', () => {
  it('formats USD across billions, millions, and standard currency', () => {
    expect(formatUsd(5_394_500_618, 0)).toBe('$5.39B')
    expect(formatUsd(18_839_714, 0)).toBe('$18.84M')
    expect(formatUsd(133.56, 2)).toBe('$133.56')
    expect(formatUsd(null)).toBe('—')
  })

  it('formats signed basis points cleanly', () => {
    expect(formatBps(15)).toBe('+15.0 bps')
    expect(formatBps(-24.6)).toBe('-24.6 bps')
    expect(formatBps(null)).toBe('—')
  })

  it('computes dollar savings between selected mint and worst mint accurately', () => {
    // Selecting -6 bps NVDAX instead of +369 bps Securitize = 375 bps saved = $3.75 per $100
    expect(computeSavingsUsd(-6, 369, 100)).toBeCloseTo(3.75, 2)
    expect(computeSavingsUsd(369, -6, 100)).toBeCloseTo(-3.75, 2)
    expect(computeSavingsUsd(null, 100, 100)).toBeNull()
  })

  it('maps preflight verdicts to guardrail tones and reasons', () => {
    const base: PreflightResult = {
      sizeUsd: 2000,
      decision: 'ALLOW',
      recommended: {
        symbol: 'NVDAX',
        solanaMint: 'Xsc9',
        issuerName: 'xStocks',
        priceUsd: 134.06,
        bpsVsConsensus: -38,
        slippageBps: 5.5,
        netEdgeBps: 32.5,
        liquidityUsd: 3_600_000,
        impactPctOfLiquidity: 0.06,
        decision: 'ALLOW',
        reasons: ['Priced within consensus at this size'],
      },
      alternatives: [],
      consensusMarkUsd: 134.4,
      summary: '$2,000 NVDAX',
    }

    expect(describePreflight(base)).toMatchObject({
      decision: 'ALLOW',
      tone: 'ok',
      sizeLabel: '$2.0K',
      reason: 'Priced within consensus at this size',
    })
    expect(describePreflight({ ...base, decision: 'WARN' })?.tone).toBe('warn')
    expect(describePreflight({ ...base, decision: 'BLOCK' })?.tone).toBe('block')
    expect(describePreflight({ ...base, recommended: null })?.reason).toBe('No Solana mint carries a live quote')
    expect(describePreflight(null)).toBeNull()
  })
})
