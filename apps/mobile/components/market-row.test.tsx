import { fireEvent, render } from '@testing-library/react-native'
import { describe, expect, it, vi } from 'vitest'
import { MarketRow } from '@/components/market-row'
import type { RwaMarketRow } from '@/lib/api'

const nvdaMarket: RwaMarketRow = {
  id: 'nvidia',
  symbol: 'NVDA',
  name: 'NVIDIA Corporation',
  assetType: 'stock',
  image: null,
  priceUsd: 133.56,
  change24hPct: 2.14,
  volume24hUsd: 18_839_714,
  marketCapUsd: 45_200_000,
  lastUpdated: '2026-12-05T14:00:00.000Z',
}

describe('MarketRow', () => {
  it('renders asset pricing, 24h change, and WIDGET badge when pinned', async () => {
    const onPress = vi.fn()
    const screen = await render(<MarketRow item={nvdaMarket} isPinned onPress={onPress} />)

    expect(screen.getByText('NVDA')).toBeTruthy()
    expect(screen.getByText('WIDGET')).toBeTruthy()
    expect(screen.getByText('$133.56')).toBeTruthy()
    expect(screen.getByText('+2.14%')).toBeTruthy()

    await fireEvent.press(screen.getByText('NVDA'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('hides WIDGET badge and handles null 24h change gracefully', async () => {
    const screen = await render(
      <MarketRow item={{ ...nvdaMarket, change24hPct: null }} isPinned={false} onPress={vi.fn()} />,
    )

    expect(screen.queryByText('WIDGET')).toBeNull()
    expect(screen.getByText('—')).toBeTruthy()
  })
})
