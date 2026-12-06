import { fireEvent, render } from '@testing-library/react-native'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { MarketsPanel, resolveSwipedAssetType } from '@/components/markets-panel'
import type { RwaMarketRow } from '@/lib/api'

vi.mock('expo-haptics', () => ({
  selectionAsync: vi.fn(() => Promise.resolve()),
}))

const SAMPLE_MARKETS: RwaMarketRow[] = [
  {
    id: 'nvidia',
    symbol: 'NVDA',
    name: 'Nvidia',
    assetType: 'stock',
    image: null,
    priceUsd: 133.98,
    marketCapUsd: 362_000_000,
    volume24hUsd: 115_000_000,
    change24hPct: 1.17,
    lastUpdated: null,
  },
  {
    id: 'sp500',
    symbol: 'SPY',
    name: 'SPDR S&P 500 ETF',
    assetType: 'etf',
    image: null,
    priceUsd: 605.4,
    marketCapUsd: 95_000_000,
    volume24hUsd: 18_000_000,
    change24hPct: 0.42,
    lastUpdated: null,
  },
  {
    id: 'gold',
    symbol: 'XAU',
    name: 'Gold',
    assetType: 'commodity',
    image: null,
    priceUsd: 3749.87,
    marketCapUsd: 5_400_000_000,
    volume24hUsd: 383_000_000,
    change24hPct: -0.26,
    lastUpdated: null,
  },
]

describe('MarketsPanel horizontal swipe tabs', () => {
  it('switches active category tab when swiping horizontally across pages', async () => {
    const onChangeAssetType = vi.fn()
    const { getByTestId } = await render(
      <MarketsPanel
        markets={SAMPLE_MARKETS}
        pinned={['nvidia']}
        search=""
        searchOpen={false}
        assetType="all"
        sortIdx={0}
        isLoading={false}
        isError={false}
        refreshing={false}
        onChangeSearch={vi.fn()}
        onChangeAssetType={onChangeAssetType}
        onCycleSort={vi.fn()}
        onOpenRwa={vi.fn()}
        onRefresh={vi.fn()}
        onRetry={vi.fn()}
      />,
    )

    const pager = getByTestId('markets-swipe-pager')
    pager.props.onMomentumScrollEnd({
      nativeEvent: { contentOffset: { x: 400, y: 0 }, layoutMeasurement: { width: 400, height: 700 } },
    })
    expect(onChangeAssetType).toHaveBeenCalledWith('stock')

    pager.props.onMomentumScrollEnd({
      nativeEvent: { contentOffset: { x: 800, y: 0 }, layoutMeasurement: { width: 400, height: 700 } },
    })
    expect(onChangeAssetType).toHaveBeenCalledWith('etf')

    pager.props.onScrollEndDrag({
      nativeEvent: {
        contentOffset: { x: 1200, y: 0 },
        layoutMeasurement: { width: 400, height: 700 },
        velocity: { x: 0, y: 0 },
      },
    })
    expect(onChangeAssetType).toHaveBeenCalledWith('commodity')

    expect(resolveSwipedAssetType(-40, 400)).toBe('all')
    expect(resolveSwipedAssetType(1800, 400)).toBe('commodity')
  })

  it('switches category when tapping a tab header directly', async () => {
    const onChangeAssetType = vi.fn()
    const { getByText } = await render(
      <MarketsPanel
        markets={SAMPLE_MARKETS}
        pinned={[]}
        search=""
        searchOpen={false}
        assetType="all"
        sortIdx={0}
        isLoading={false}
        isError={false}
        refreshing={false}
        onChangeSearch={vi.fn()}
        onChangeAssetType={onChangeAssetType}
        onCycleSort={vi.fn()}
        onOpenRwa={vi.fn()}
        onRefresh={vi.fn()}
        onRetry={vi.fn()}
      />,
    )

    await fireEvent.press(getByText('Commodities'))
    expect(onChangeAssetType).toHaveBeenCalledWith('commodity')
  })
})
