import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { FlashValue } from '@/components/live-primitives'
import { Sparkline } from '@/components/sparkline'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type WidgetSummaryItem } from '@/lib/api'

export function HomeSpotlightCard({
  items,
  imageById,
  onSelect,
}: {
  items: WidgetSummaryItem[]
  imageById: Record<string, string | null>
  onSelect: (id: string) => void
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  if (!items || items.length === 0) return null

  const active = items.find((it) => it.id === selectedId) ?? items[0]
  const chg = active.change24hPct
  const chgUp = (chg ?? 0) >= 0
  const goodMint = active.bestMintBps !== null && active.bestMintBps <= 25
  const hasSavings =
    active.savingsPer100Usd !== null && active.savingsPer100Usd !== undefined && active.savingsPer100Usd >= 0.05

  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.kicker}>LIVE EDGE SPOTLIGHT</Text>
        <Text style={styles.sub}>Tap ticker to compare</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {items.map((it) => {
          const isActive = it.id === active.id
          const good = it.bestMintBps !== null && it.bestMintBps <= 25
          return (
            <Pressable
              key={it.id}
              onPress={() => setSelectedId(it.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={[styles.chip, isActive && styles.chipActive]}
            >
              <Text style={[styles.chipSym, isActive && styles.chipSymActive]}>{it.symbol}</Text>
              <Text style={[styles.chipBps, monoNum, { color: good ? colors.emerald : colors.amber }]}>
                {it.bestMintBps !== null ? formatBps(it.bestMintBps) : `${it.dispersionPct.toFixed(1)}%`}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      <Pressable
        onPress={() => onSelect(active.id)}
        accessibilityRole="button"
        accessibilityLabel={`Reconcile and swap ${active.symbol}`}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        <View style={styles.topRow}>
          <View style={styles.titleWrap}>
            <TokenAvatar uri={active.image ?? imageById[active.id]} symbol={active.symbol} size={36} />
            <View style={styles.flex}>
              <Text style={styles.sym}>{active.symbol}</Text>
              <Text style={styles.venues} numberOfLines={1}>
                {active.venueCount} venues · {active.dispersionPct.toFixed(2)}% spread
              </Text>
            </View>
          </View>
          {hasSavings ? (
            <View style={styles.saveBadge}>
              <Text style={[styles.saveText, monoNum]}>SAVE ${active.savingsPer100Usd!.toFixed(2)} / $100</Text>
            </View>
          ) : (
            <View style={styles.neutralBadge}>
              <Text style={[styles.neutralBadgeText, monoNum]}>{active.dispersionPct.toFixed(2)}% GAP</Text>
            </View>
          )}
        </View>

        <View style={styles.priceRow}>
          <View style={styles.priceLeft}>
            <Text style={styles.markLabel}>GLOBAL CONSENSUS MARK</Text>
            <FlashValue
              numericValue={active.consensusMarkUsd}
              formatted={formatUsd(active.consensusMarkUsd, 2)}
              style={styles.heroPrice}
            />
            {chg !== null && chg !== undefined ? (
              <Text style={[styles.delta, monoNum, { color: chgUp ? colors.emerald : colors.crimson }]}>
                {chgUp ? '↗ +' : '↘ '}
                {chg.toFixed(2)}% (24h)
              </Text>
            ) : null}
          </View>
          {active.sparkline && active.sparkline.length >= 2 ? (
            <View style={styles.sparkBox}>
              <Sparkline points={active.sparkline} height={44} />
              <Text style={styles.sparkLabel}>7D TREND</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.compareRow}>
          <View style={[styles.mintBox, styles.mintBoxBest]}>
            <Text style={styles.mintKicker}>BEST SOLANA MINT</Text>
            <Text style={styles.mintVal} numberOfLines={1}>
              {active.bestMintSymbol ?? '—'}
            </Text>
            <Text style={[styles.mintBps, monoNum, { color: goodMint ? colors.emerald : colors.amber }]}>
              {formatBps(active.bestMintBps)}
            </Text>
          </View>
          <View style={[styles.mintBox, styles.mintBoxWorst]}>
            <Text style={styles.mintKicker}>WIDEST / TRAP MINT</Text>
            <Text style={styles.mintVal} numberOfLines={1}>
              {active.worstMintSymbol ?? 'Single liquid mint'}
            </Text>
            <Text
              style={[
                styles.mintBps,
                monoNum,
                {
                  color:
                    active.worstMintBps !== null && active.worstMintBps !== undefined
                      ? colors.crimson
                      : colors.textMuted,
                },
              ]}
            >
              {active.worstMintBps !== null && active.worstMintBps !== undefined ? formatBps(active.worstMintBps) : '—'}
            </Text>
          </View>
        </View>

        <View style={styles.ctaBar}>
          <Text style={styles.ctaText}>Reconcile Mints & Swap via Seed Vault</Text>
          <Text style={styles.ctaArrow}>→</Text>
        </View>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { color: colors.textSecondary, fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  sub: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  chipRow: { gap: 7, paddingRight: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  chipActive: { backgroundColor: colors.surfaceElevated, borderColor: colors.emeraldBorder },
  chipSym: { color: colors.textSecondary, fontSize: 12, fontWeight: '800' },
  chipSymActive: { color: colors.text },
  chipBps: { fontSize: 11, fontWeight: '800' },
  card: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.lg,
    padding: 16,
    gap: 13,
  },
  cardPressed: { opacity: 0.92, transform: [{ scale: 0.992 }] },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  flex: { flex: 1 },
  sym: { color: colors.text, fontSize: 17, fontWeight: '900', letterSpacing: -0.3 },
  venues: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  saveBadge: {
    backgroundColor: colors.emeraldBg,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  saveText: { color: colors.emerald, fontSize: 10, fontWeight: '900', letterSpacing: 0.3 },
  neutralBadge: {
    backgroundColor: colors.amberBg,
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  neutralBadgeText: { color: colors.amber, fontSize: 10, fontWeight: '800' },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  priceLeft: { gap: 2 },
  markLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  heroPrice: { color: colors.text, fontSize: 32, fontWeight: '900', letterSpacing: -1.0 },
  delta: { fontSize: 12, fontWeight: '800' },
  sparkBox: { width: 124, alignItems: 'flex-end', gap: 3 },
  sparkLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  compareRow: { flexDirection: 'row', gap: 8 },
  mintBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  mintBoxBest: { borderColor: colors.emeraldBorder },
  mintBoxWorst: { borderColor: colors.hairline },
  mintKicker: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  mintVal: { color: colors.text, fontSize: 13, fontWeight: '800' },
  mintBps: { fontSize: 11, fontWeight: '800' },
  ctaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.emerald,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  ctaText: { color: colors.emeraldInk, fontSize: 13, fontWeight: '900', letterSpacing: 0.1 },
  ctaArrow: { color: colors.emeraldInk, fontSize: 15, fontWeight: '900' },
})
