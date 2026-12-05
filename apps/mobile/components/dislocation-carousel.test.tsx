import { fireEvent, render } from '@testing-library/react-native'
import { describe, expect, it, vi } from 'vitest'
import { DislocationCarousel } from '@/components/dislocation-carousel'
import type { WidgetSummaryItem } from '@/lib/api'

const sampleItems: WidgetSummaryItem[] = [
  {
    id: 'nvidia',
    symbol: 'NVDA',
    name: 'Nvidia',
    consensusMarkUsd: 133.87,
    dispersionPct: 3.3,
    venueCount: 70,
    bestMintSymbol: 'NVDAX',
    bestMintIssuer: 'xStocks',
    bestMintBps: -6.0,
    bestMintAddress: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
  },
]

describe('DislocationCarousel', () => {
  it('renders live spread card and invokes onSelect when pressed', async () => {
    const onSelect = vi.fn()
    const screen = await render(<DislocationCarousel items={sampleItems} imageById={{}} onSelect={onSelect} />)

    expect(screen.getByText('LIVE SPREAD DISLOCATIONS')).toBeTruthy()
    expect(screen.getByText('$133.87')).toBeTruthy()
    expect(screen.getByText('3.30%')).toBeTruthy()
    expect(screen.getByText('Best NVDAX')).toBeTruthy()
    expect(screen.getByText('-6.0 bps')).toBeTruthy()

    await fireEvent.press(screen.getByText('Best NVDAX'))
    expect(onSelect).toHaveBeenCalledWith('nvidia')
  })

  it('returns null when no items exist', async () => {
    const screen = await render(<DislocationCarousel items={[]} imageById={{}} onSelect={vi.fn()} />)
    expect(screen.queryByText('LIVE SPREAD DISLOCATIONS')).toBeNull()
  })
})
