import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FlashValue } from '@/components/live-primitives'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, fonts, monoNum } from '@/constants/theme'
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
      <TokenAvatar uri={item.image} symbol={item.symbol} size={36} />

      <View style={styles.cardLeft}>
        <View style={styles.symbolRow}>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <Text style={styles.typeTag}>{item.assetType.toUpperCase()}</Text>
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
        <FlashValue numericValue={item.priceUsd} formatted={formatUsd(item.priceUsd, 2)} style={styles.price} />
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
    </Pressable>
  )
}

const styles = StyleSheet.create({
  marketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  cardPressed: { backgroundColor: colors.surface },
  cardLeft: { flex: 1, gap: 2 },
  cardRight: { alignItems: 'flex-end', justifyContent: 'center', gap: 4 },
  symbolRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  symbol: { color: colors.text, fontFamily: fonts.display, fontSize: 15, letterSpacing: -0.2 },
  typeTag: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 9, letterSpacing: 0.4 },
  pinBadge: {
    color: colors.emerald,
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 0.4,
  },
  name: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 13 },
  subMeta: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 10, marginTop: 1 },
  price: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 15 },
  change: { fontFamily: fonts.mono, fontSize: 12 },
})
