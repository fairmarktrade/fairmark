import React, { useEffect, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts, monoNum } from '@/constants/theme'
import { formatBps, formatUsd, type RwaMarketRow, type WidgetSummaryItem } from '@/lib/api'

interface TapeEntry {
  id: string
  symbol: string
  priceText: string
  deltaText: string
  tone: 'emerald' | 'crimson' | 'amber'
}

function buildTapeEntries(summary: WidgetSummaryItem[], markets: RwaMarketRow[]): TapeEntry[] {
  const entries: TapeEntry[] = []
  const seen = new Set<string>()

  for (const s of summary) {
    seen.add(s.id)
    const bps = s.bestMintBps
    entries.push({
      id: s.id,
      symbol: s.symbol,
      priceText: formatUsd(s.consensusMarkUsd, 2),
      deltaText: bps !== null ? formatBps(bps) : `${s.dispersionPct.toFixed(2)}%`,
      tone: bps !== null && bps <= 25 ? 'emerald' : 'amber',
    })
  }

  for (const m of markets) {
    if (entries.length >= 10) break
    if (seen.has(m.id) || m.priceUsd === null) continue
    seen.add(m.id)
    const chg = m.change24hPct ?? 0
    entries.push({
      id: m.id,
      symbol: m.symbol,
      priceText: formatUsd(m.priceUsd, 2),
      deltaText: `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`,
      tone: chg >= 0 ? 'emerald' : 'crimson',
    })
  }
  return entries
}

export function LiveTickerTape({
  summaryItems,
  markets,
  onSelect,
}: {
  summaryItems: WidgetSummaryItem[]
  markets: RwaMarketRow[]
  onSelect: (id: string) => void
}) {
  const entries = buildTapeEntries(summaryItems, markets)
  const [trackWidth, setTrackWidth] = useState(0)
  const [translateX] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (trackWidth <= 0) return
    translateX.setValue(0)
    // Calm institutional tape pace (~34 px/sec)
    const duration = Math.max(12_000, Math.round((trackWidth / 34) * 1000))
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: -trackWidth,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    )
    loop.start()
    return () => loop.stop()
  }, [trackWidth, translateX])

  if (entries.length === 0) return null

  const renderGroup = (suffix: string, measure: boolean) => (
    <View
      key={suffix}
      style={styles.group}
      onLayout={
        measure
          ? (e) => {
              const w = Math.round(e.nativeEvent.layout.width)
              if (w > 0 && Math.abs(w - trackWidth) > 4) setTrackWidth(w)
            }
          : undefined
      }
    >
      {entries.map((entry) => {
        const toneColor =
          entry.tone === 'emerald' ? colors.emerald : entry.tone === 'crimson' ? colors.crimson : colors.amber
        return (
          <Pressable
            key={`${entry.id}-${suffix}`}
            onPress={() => onSelect(entry.id)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${entry.symbol} terminal`}
            style={styles.item}
          >
            <Text style={styles.sym}>{entry.symbol}</Text>
            <Text style={[styles.price, monoNum]}>{entry.priceText}</Text>
            <Text style={[styles.delta, monoNum, { color: toneColor }]}>{entry.deltaText}</Text>
            <Text style={styles.sep}>·</Text>
          </Pressable>
        )
      })}
    </View>
  )

  return (
    <View style={styles.strip}>
      <Animated.View style={[styles.track, { transform: [{ translateX }] }]}>
        {renderGroup('a', true)}
        {renderGroup('b', false)}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  strip: {
    height: 30,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 5,
    height: 30,
  },
  sym: { color: colors.text, fontFamily: fonts.sansSemi, fontSize: 11, letterSpacing: 0.2 },
  price: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
  delta: { fontFamily: fonts.mono, fontSize: 11 },
  sep: { color: colors.textMuted, fontSize: 11, marginLeft: 5 },
})
