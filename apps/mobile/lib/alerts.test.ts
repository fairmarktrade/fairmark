import { describe, expect, it } from 'vitest'
import { evaluateTriggeredAlerts } from '@/lib/alerts'
import type { WidgetSummaryItem } from '@/lib/api'
import type { SpreadAlertRule } from '@/lib/storage'

const sampleItems: WidgetSummaryItem[] = [
  {
    id: 'nvidia',
    symbol: 'NVDA',
    name: 'Nvidia',
    consensusMarkUsd: 134.05,
    dispersionPct: 0.42,
    venueCount: 69,
    bestMintSymbol: 'NVDAX',
    bestMintIssuer: 'Backed',
    bestMintBps: -12.7,
    bestMintAddress: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
  },
  {
    id: 'circle-internet-group',
    symbol: 'CRCL',
    name: 'Circle',
    consensusMarkUsd: 43.64,
    dispersionPct: 1.1,
    venueCount: 24,
    bestMintSymbol: 'CRCLX',
    bestMintIssuer: 'Backed',
    bestMintBps: 59.7,
    bestMintAddress: 'CRCLx11111111111111111111111111111111111111',
  },
]

describe('evaluateTriggeredAlerts', () => {
  it('returns only armed alerts whose best Solana mint is within maxBpsPremium', () => {
    const rules: SpreadAlertRule[] = [
      { rwaId: 'nvidia', symbol: 'NVDA', maxBpsPremium: 25, minVolumeUsd: 0, createdAt: '2026-12-06T00:00:00Z' },
      {
        rwaId: 'circle-internet-group',
        symbol: 'CRCL',
        maxBpsPremium: 25,
        minVolumeUsd: 0,
        createdAt: '2026-12-06T00:00:00Z',
      },
    ]

    const hits = evaluateTriggeredAlerts(rules, sampleItems)
    expect(hits).toHaveLength(1)
    expect(hits[0].rule.rwaId).toBe('nvidia')
    expect(hits[0].bestMintSymbol).toBe('NVDAX')
    expect(hits[0].bestMintBps).toBe(-12.7)
  })
})
