import { describe, expect, it } from 'vitest'
import { formatBps, formatUsd } from './api'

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
})
