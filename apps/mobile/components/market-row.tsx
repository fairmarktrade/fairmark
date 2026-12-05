import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, monoNum } from '@/constants/theme'
import { formatUsd, type RwaMarketRow } from '@/lib/api'

export function MarketRow({ item, isPinned, onPress }: { item: RwaMarketRow; isPinned: boolean; onPress: () => void }) {
  const chg = item.change24hPct
  const isUp = (chg ?? 0) >= 0

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.marketCard, pressed && styles.cardPressed]}>
      <View style={styles.cardLeft}>
        <View style={styles.symbolRow}>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <Text style={styles.typePill}>{item.assetType.toUpperCase()}</Text>
          {isPinned ? <Text style={styles.pinBadge}>WIDGET</Text> : null}
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.subMeta}>
          24h Vol {formatUsd(item.volume24hUsd, 0)} · MCap {formatUsd(item.marketCapUsd, 0)}
        </Text>
      </View>

      <View style={styles.cardRight}>
        <Text style={[styles.price, monoNum]}>{formatUsd(item.priceUsd, 2)}</Text>
        <Text
          style={[
            styles.change,
            monoNum,
            { color: chg === null ? colors.textMuted : isUp ? colors.emerald : colors.crimson },
          ]}
        >
          {chg === null ? '—' : `${isUp ? '+' : ''}${chg.toFixed(2)}%`}
        </Text>
        <Text style={styles.compareCta}>Compare mints →</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  marketCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  cardPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  cardLeft: { flex: 1, gap: 3 },
  cardRight: { alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  symbolRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  symbol: { color: colors.text, fontSize: 16, fontWeight: '800' },
  typePill: {
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '700',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  pinBadge: {
    color: colors.emerald,
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: colors.emeraldBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  name: { color: colors.textSecondary, fontSize: 13 },
  subMeta: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  price: { color: colors.text, fontSize: 16, fontWeight: '800' },
  change: { fontSize: 12, fontWeight: '700' },
  compareCta: { color: colors.emerald, fontSize: 11, fontWeight: '700', marginTop: 2 },
})
