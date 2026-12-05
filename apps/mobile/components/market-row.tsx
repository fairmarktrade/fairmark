import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, monoNum, radii } from '@/constants/theme'
import { formatUsd, type RwaMarketRow } from '@/lib/api'

export function MarketRow({ item, isPinned, onPress }: { item: RwaMarketRow; isPinned: boolean; onPress: () => void }) {
  const chg = item.change24hPct
  const isUp = (chg ?? 0) >= 0

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Compare Solana mints for ${item.symbol}`}
      style={({ pressed }) => [styles.marketCard, pressed && styles.cardPressed]}
    >
      <TokenAvatar uri={item.image} symbol={item.symbol} size={38} />

      <View style={styles.cardLeft}>
        <View style={styles.symbolRow}>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <Text style={styles.typePill}>{item.assetType.toUpperCase()}</Text>
          {isPinned ? <Text style={styles.pinBadge}>WIDGET</Text> : null}
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.subMeta, monoNum]}>
          Vol {formatUsd(item.volume24hUsd, 0)} · Cap {formatUsd(item.marketCapUsd, 0)}
        </Text>
      </View>

      <View style={styles.cardRight}>
        <Text style={[styles.price, monoNum]}>{formatUsd(item.priceUsd, 2)}</Text>
        <View
          style={[styles.changePill, chg === null ? styles.changeNeutral : isUp ? styles.changeUp : styles.changeDown]}
        >
          <Text
            style={[
              styles.change,
              monoNum,
              { color: chg === null ? colors.textMuted : isUp ? colors.emerald : colors.crimson },
            ]}
          >
            {chg === null ? '—' : `${isUp ? '+' : ''}${chg.toFixed(2)}%`}
          </Text>
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  marketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  cardPressed: { backgroundColor: colors.surfaceElevated, transform: [{ scale: 0.992 }] },
  cardLeft: { flex: 1, gap: 2 },
  cardRight: { alignItems: 'flex-end', justifyContent: 'center', gap: 5 },
  symbolRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  symbol: { color: colors.text, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  typePill: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
  },
  pinBadge: {
    color: colors.emerald,
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: colors.emeraldBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
  },
  name: { color: colors.textSecondary, fontSize: 13, fontWeight: '500' },
  subMeta: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  price: { color: colors.text, fontSize: 15, fontWeight: '800' },
  changePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  changeNeutral: { backgroundColor: colors.surfaceElevated },
  changeUp: { backgroundColor: colors.emeraldBg },
  changeDown: { backgroundColor: colors.crimsonBg },
  change: { fontSize: 11, fontWeight: '800' },
})
