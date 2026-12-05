import React from 'react'
import { StyleSheet, View } from 'react-native'
import { colors } from '@/constants/theme'

export function Sparkline({ points, height = 44 }: { points: { ts: number; price: number }[]; height?: number }) {
  if (!points || points.length < 2) return null

  const prices = points.map((p) => p.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const span = max - min || 1
  const positive = prices[prices.length - 1] >= prices[0]
  const barColor = positive ? colors.emerald : colors.crimson

  return (
    <View style={[styles.container, { height }]}>
      {prices.map((val, idx) => {
        const ratio = (val - min) / span
        const barH = Math.max(4, Math.round(ratio * (height - 4)) + 2)
        return (
          <View
            key={idx}
            style={[
              styles.bar,
              {
                height: barH,
                backgroundColor: barColor,
                opacity: idx === prices.length - 1 ? 1 : 0.45 + ratio * 0.45,
              },
            ]}
          />
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    paddingTop: 4,
  },
  bar: {
    flex: 1,
    borderRadius: 2,
    minWidth: 2,
  },
})
