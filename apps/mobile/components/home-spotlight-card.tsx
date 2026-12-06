import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { ArrowRightIcon } from '@/components/icons'
import { FlashValue } from '@/components/live-primitives'
import { Sparkline } from '@/components/sparkline'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type WidgetSummaryItem } from '@/lib/api'

export function HomeSpotlightCard({
  items,
  activeId,
  onSelectActiveId,
  onSelect,
}: {
  items: WidgetSummaryItem[]
  activeId?: string | null
  onSelectActiveId?: (id: string) => void
  imageById?: Record<string, string | null>
  onSelect: (id: string) => void
}) {
  const [localId, setLocalId] = useState<string | null>(null)
  if (!items || items.length === 0) return null

  const selectedId = activeId ?? localId
  const active = items.find((it) => it.id === selectedId) ?? items[0]
  const shortName = active.name.split(/\s+/)[0]
  const chg = active.change24hPct
  const chgUp = (chg ?? 0) >= 0
  const hasSavings =
    active.savingsPer100Usd !== null && active.savingsPer100Usd !== undefined && active.savingsPer100Usd >= 0.05

  return (
    <View style={styles.section}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.switcherRow}>
        {items.map((it) => {
          const isActive = it.id === active.id
          return (
            <Pressable
              key={it.id}
              onPress={() => {
                setLocalId(it.id)
                onSelectActiveId?.(it.id)
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={styles.switchItem}
            >
              <View style={styles.switchLabelRow}>
                {isActive ? <View style={styles.activeDot} /> : null}
                <Text style={[styles.switchSym, isActive && styles.switchSymActive]}>{it.symbol}</Text>
              </View>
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
          <View style={styles.titleRow}>
            <Text style={styles.sym}>{active.symbol}</Text>
            <Text style={styles.sep}>·</Text>
            <Text style={styles.name} numberOfLines={1}>
              {shortName}
            </Text>
          </View>
          {hasSavings ? (
            <View style={styles.voltPill}>
              <Text style={[styles.voltPillText, monoNum]}>Save ${active.savingsPer100Usd!.toFixed(2)} / $100</Text>
            </View>
          ) : (
            <View style={styles.mutedPill}>
              <Text style={[styles.mutedPillText, monoNum]}>{active.venueCount} venues</Text>
            </View>
          )}
        </View>

        <View style={styles.priceRow}>
          <FlashValue
            numericValue={active.consensusMarkUsd}
            formatted={formatUsd(active.consensusMarkUsd, 2)}
            style={styles.heroPrice}
          />
          {chg !== null && chg !== undefined ? (
            <Text style={[styles.delta, monoNum, { color: chgUp ? colors.emerald : colors.crimson }]}>
              {chgUp ? '+' : ''}
              {chg.toFixed(2)}% <Text style={styles.deltaSuffix}>24h</Text>
            </Text>
          ) : null}
        </View>

        {active.sparkline && active.sparkline.length >= 2 ? (
          <View style={styles.chartWrap}>
            <Sparkline points={active.sparkline} height={92} accentColor={colors.emerald} />
          </View>
        ) : null}

        <View style={styles.compareBand}>
          <View style={styles.compareCol}>
            <Text style={styles.compareLabel}>Best Mint:</Text>
            <Text style={[styles.compareVal, monoNum]} numberOfLines={1}>
              {active.bestMintSymbol ?? '—'} {formatBps(active.bestMintBps)}
            </Text>
          </View>
          <View style={styles.verticalRule} />
          <View style={styles.compareCol}>
            <Text style={styles.compareLabel}>Trap Mint:</Text>
            <Text style={[styles.compareVal, monoNum]} numberOfLines={1}>
              {active.worstMintSymbol ?? '—'}{' '}
              {active.worstMintBps !== null && active.worstMintBps !== undefined ? formatBps(active.worstMintBps) : '—'}
            </Text>
          </View>
        </View>

        <View style={styles.ctaBar}>
          <Text style={styles.ctaText}>Reconcile & Swap</Text>
          <ArrowRightIcon size={16} color={colors.ctaInk} />
        </View>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  switcherRow: { gap: 18, paddingHorizontal: 2 },
  switchItem: { paddingVertical: 4 },
  switchLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  activeDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.emerald },
  switchSym: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 13, letterSpacing: 0.2 },
  switchSymActive: { color: colors.text, fontFamily: fonts.display },
  card: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.lg,
    padding: 18,
    gap: 13,
  },
  cardPressed: { opacity: 0.94, transform: [{ scale: 0.994 }] },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  sym: { color: colors.text, fontFamily: fonts.display, fontSize: 16 },
  sep: { color: colors.textMuted, fontSize: 14 },
  name: { color: colors.textSecondary, fontFamily: fonts.sansMed, fontSize: 14, flexShrink: 1 },
  voltPill: {
    backgroundColor: colors.emerald,
    borderRadius: radii.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  voltPillText: { color: colors.emeraldInk, fontFamily: fonts.sansBold, fontSize: 11 },
  mutedPill: {
    backgroundColor: colors.surfaceInteractive,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  mutedPillText: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  heroPrice: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 38,
    letterSpacing: -1.2,
  },
  delta: { fontFamily: fonts.mono, fontSize: 14 },
  deltaSuffix: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 13 },
  chartWrap: { marginHorizontal: -4 },
  compareBand: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
    paddingTop: 14,
    gap: 14,
  },
  compareCol: { flex: 1, gap: 4 },
  verticalRule: { width: StyleSheet.hairlineWidth, height: 34, backgroundColor: colors.hairline },
  compareLabel: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12 },
  compareVal: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 12 },
  ctaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.ctaBg,
    borderRadius: radii.pill,
    paddingVertical: 14,
  },
  ctaText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 15, letterSpacing: -0.1 },
})
