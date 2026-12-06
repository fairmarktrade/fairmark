import { fireEvent, render } from '@testing-library/react-native'
import { describe, expect, it, vi } from 'vitest'
import { HomeCockpit } from '@/components/home-cockpit'
import { formatCountdown } from '@/lib/api'

const sampleSession = {
  phase: 'WEEKEND_GAP' as const,
  label: 'Weekend Gap',
  detail: 'Wall St closed — Solana RWA & perps pricing live 24/7',
  tradFiOpen: false,
  solanaAlwaysOpen: true as const,
  etTimeLabel: 'Sat 19:00 ET',
  nextTransitionIso: new Date(Date.now() + 3_723_000).toISOString(),
  nextTransitionLabel: '23/5 opens',
}

const sampleSummary = [
  {
    id: 'nvidia',
    symbol: 'NVDA',
    name: 'Nvidia',
    image: null,
    consensusMarkUsd: 133.56,
    dispersionPct: 1.04,
    venueCount: 69,
    change24hPct: 0.35,
    volume24hUsd: 122_000_000,
    bestMintSymbol: 'NVDAX',
    bestMintIssuer: 'xStocks',
    bestMintBps: 0.8,
    bestMintAddress: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    worstMintSymbol: 'NVDAON',
    worstMintBps: 2794.6,
    savingsPer100Usd: 27.94,
    sparkline: [
      { ts: 1, price: 130 },
      { ts: 2, price: 132 },
      { ts: 3, price: 133.56 },
    ],
  },
  {
    id: 'gold',
    symbol: 'XAU',
    name: 'Gold',
    image: null,
    consensusMarkUsd: 3783.84,
    dispersionPct: 1.45,
    venueCount: 100,
    change24hPct: 0.0,
    volume24hUsd: 423_000_000,
    bestMintSymbol: 'XAUT0',
    bestMintIssuer: 'Tether',
    bestMintBps: -90.9,
    bestMintAddress: 'AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P',
    worstMintSymbol: 'DGLD',
    worstMintBps: 90.5,
    savingsPer100Usd: 1.81,
    sparkline: [
      { ts: 1, price: 3700 },
      { ts: 2, price: 3750 },
      { ts: 3, price: 3783.84 },
    ],
  },
]

const sampleMarkets = [
  {
    id: 'strategy',
    symbol: 'MSTR',
    name: 'Strategy',
    assetType: 'stock',
    image: null,
    priceUsd: 56.87,
    marketCapUsd: 115_000_000,
    volume24hUsd: 48_000_000,
    change24hPct: -8.28,
    lastUpdated: null,
  },
]

describe('HomeCockpit and countdown helpers', () => {
  it('formats HH:MM:SS session countdown cleanly', () => {
    const now = Date.parse('2026-12-06T00:00:00Z')
    expect(formatCountdown('2026-12-07T02:00:00Z', now)).toBe('26:00:00')
    expect(formatCountdown(null, now)).toBeNull()
  })

  it('switches spotlight asset, toggles pulse segments, and invokes navigation callbacks', async () => {
    const onOpenRwa = vi.fn()
    const onOpenMarkets = vi.fn()
    const onOpenSeeker = vi.fn()

    const screen = await render(
      <HomeCockpit
        session={sampleSession}
        markets={sampleMarkets}
        summaryItems={sampleSummary}
        imageById={{}}
        pinned={['nvidia']}
        alerts={[]}
        walletConnected={false}
        clipboardHit={null}
        lastSyncedAt={Date.now()}
        refreshing={false}
        onRefresh={vi.fn()}
        onOpenRwa={onOpenRwa}
        onOpenMarkets={onOpenMarkets}
        onOpenSeeker={onOpenSeeker}
        onRemoveAlert={vi.fn()}
      />,
    )

    expect(screen.getByText('LIVE EDGE SPOTLIGHT')).toBeTruthy()
    expect(screen.getByText('SAVE $27.94 / $100')).toBeTruthy()

    await fireEvent.press(screen.getByText('Top Movers'))
    expect(screen.getAllByText('-8.28%').length).toBeGreaterThan(0)

    await fireEvent.press(screen.getByText('Watchlist (1)'))
    expect(screen.getByText('Widget · Best NVDAX')).toBeTruthy()

    await fireEvent.press(screen.getByText('Reconcile Mints & Swap via Seed Vault'))
    expect(onOpenRwa).toHaveBeenCalledWith('nvidia')

    await fireEvent.press(screen.getByText('Connect'))
    expect(onOpenSeeker).toHaveBeenCalled()
  })
})
