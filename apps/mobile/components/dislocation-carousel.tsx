import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type WidgetSummaryItem } from '@/lib/api'

export function DislocationCarousel({
  items,
  imageById,
  onSelect,
}: {
  items: WidgetSummaryItem[]
  imageById: Record<string, string | null>
  onSelect: (id: string) => void
}) {
  if (!items || items.length === 0) return null

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Text style={styles.kicker}>LIVE SPREAD DISLOCATIONS</Text>
        <Text style={styles.sub}>Consensus vs best Solana mint</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast"
      >
        {items.map((item) => {
          const wideSpread = item.dispersionPct >= 1.5
          const goodMint = item.bestMintBps !== null && item.bestMintBps <= 25
          return (
            <Pressable
              key={item.id}
              onPress={() => onSelect(item.id)}
              accessibilityRole="button"
              accessibilityLabel={`Inspect ${item.symbol} live spread`}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.cardTop}>
                <TokenAvatar uri={imageById[item.id]} symbol={item.symbol} size={30} />
                <View style={styles.titleCol}>
                  <Text style={styles.symbol}>{item.symbol}</Text>
                  <Text style={styles.venues}>{item.venueCount} venues</Text>
                </View>
                <View style={[styles.spreadPill, wideSpread && styles.spreadPillHot]}>
                  <Text style={[styles.spreadText, monoNum, wideSpread && styles.spreadTextHot]}>
                    {item.dispersionPct.toFixed(2)}%
                  </Text>
                </View>
              </View>

              <Text style={[styles.mark, monoNum]}>{formatUsd(item.consensusMarkUsd, 2)}</Text>

              <View style={styles.mintStrip}>
                <Text style={styles.mintLabel} numberOfLines={1}>
                  {item.bestMintSymbol ? `Best ${item.bestMintSymbol}` : 'No SPL mint'}
                </Text>
                <Text style={[styles.mintBps, monoNum, { color: goodMint ? colors.emerald : colors.amber }]}>
                  {formatBps(item.bestMintBps)}
                </Text>
              </View>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
    marginBottom: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  kicker: { color: colors.textMuted, fontFamily: fonts.monoBold, fontSize: 10, letterSpacing: 1.0 },
  sub: { color: colors.textMuted, fontFamily: fonts.sans, fontSize: 11 },
  scrollContent: { gap: 10, paddingRight: 4 },
  card: {
    width: 204,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.md,
    padding: 13,
    gap: 10,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleCol: { flex: 1 },
  symbol: { color: colors.text, fontFamily: fonts.display, fontSize: 15 },
  venues: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 10 },
  spreadPill: {
    backgroundColor: colors.surfaceInteractive,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  spreadPillHot: { backgroundColor: colors.amberBg },
  spreadText: { color: colors.textSecondary, fontFamily: fonts.monoBold, fontSize: 10 },
  spreadTextHot: { color: colors.amber },
  mark: { color: colors.text, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.5 },
  mintStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg,
    borderRadius: radii.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
    gap: 6,
  },
  mintLabel: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 11, flex: 1 },
  mintBps: { fontFamily: fonts.monoBold, fontSize: 11 },
})
