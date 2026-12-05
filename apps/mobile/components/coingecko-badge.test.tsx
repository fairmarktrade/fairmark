import { render } from '@testing-library/react-native'
import { describe, expect, it } from 'vitest'
import { CoinGeckoBadge } from '@/components/coingecko-badge'

describe('CoinGeckoBadge', () => {
  it('renders CoinGecko API attribution and FairMark computed-label disclosure', async () => {
    const screen = await render(<CoinGeckoBadge mode="analyst_pro" />)
    expect(screen.getByText('Data by Coingecko API · Scores & labels by FairMark')).toBeTruthy()
    expect(screen.getByText('ANALYST PRO')).toBeTruthy()
  })

  it('supports compact sticky bar label and demo key badge', async () => {
    const screen = await render(<CoinGeckoBadge mode="demo_key" compact />)
    expect(screen.getByText('Data by Coingecko API · Labels by FairMark')).toBeTruthy()
    expect(screen.getByText('DEMO KEY')).toBeTruthy()
  })
})
