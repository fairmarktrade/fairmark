import { act, fireEvent, render } from '@testing-library/react-native'
import { View } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LaunchSplash } from '@/components/launch-splash'

vi.mock('expo-image', () => ({
  Image: (props: Record<string, unknown>) => <View {...props} />,
}))

describe('LaunchSplash', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders Long Tail inspired CoinGecko API lockup, split headline, and callouts', async () => {
    const screen = await render(<LaunchSplash holdMs={5000} fadeMs={10} />)

    expect(screen.getByTestId('launch-splash')).toBeTruthy()
    expect(screen.getByText('coingecko')).toBeTruthy()
    expect(screen.getByText('API')).toBeTruthy()
    expect(screen.getByText('FairMark')).toBeTruthy()
    expect(screen.getByText('See the')).toBeTruthy()
    expect(screen.getByText('real price.')).toBeTruthy()
    expect(screen.getByText('Data by CoinGecko API · Analyst Pro')).toBeTruthy()
  })

  it('auto-dismisses after hold duration and notifies onFinish', async () => {
    vi.useFakeTimers()
    const onFinish = vi.fn()
    const screen = await render(<LaunchSplash holdMs={1000} fadeMs={0} onFinish={onFinish} />)

    expect(screen.getByTestId('launch-splash')).toBeTruthy()

    await act(async () => {
      vi.advanceTimersByTime(1100)
    })

    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('launch-splash')).toBeNull()
  })

  it('allows immediate tap-to-dismiss', async () => {
    const onFinish = vi.fn()
    const screen = await render(<LaunchSplash holdMs={10000} fadeMs={0} onFinish={onFinish} />)

    await fireEvent.press(screen.getByLabelText('Dismiss FairMark splash screen'))
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('launch-splash')).toBeNull()
  })
})
