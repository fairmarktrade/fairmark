import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, monoNum } from '@/constants/theme'
import { formatBps, formatUsd, type RankedSolanaMint } from '@/lib/api'

export function MintCard({
  mint,
  rank,
  selected,
  onSelect,
}: {
  mint: RankedSolanaMint
  rank: number
  selected: boolean
  onSelect: () => void
}) {
  const isBest = mint.verdict === 'BEST_MINT'
  const isThin = mint.verdict === 'THIN_DEPTH'
  const bpsColor =
    mint.bpsVsConsensus === null
      ? colors.textMuted
      : mint.bpsVsConsensus <= 25
        ? colors.emerald
        : mint.bpsVsConsensus > 100
          ? colors.crimson
          : colors.amber

  return (
    <Pressable onPress={onSelect} style={[styles.mintCard, selected && styles.mintCardSelected]}>
      <View style={styles.mintTop}>
        <View style={{ flex: 1 }}>
          <View style={styles.mintHeaderRow}>
            <Text style={styles.rankTag}>#{rank}</Text>
            <Text style={styles.mintSymbol}>{mint.symbol}</Text>
            <Text style={[styles.verdictPill, isBest && styles.verdictBest, isThin && styles.verdictThin]}>
              {isBest ? 'BEST MINT' : isThin ? 'THIN / EXPENSIVE' : 'LIQUID'}
            </Text>
          </View>
          <Text style={styles.issuerName}>
            {mint.issuerName}
            {mint.symbolCollision ? ' · Colliding ticker' : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.mintPrice, monoNum]}>{formatUsd(mint.priceUsd, 2)}</Text>
          <Text style={[styles.mintBps, monoNum, { color: bpsColor }]}>{formatBps(mint.bpsVsConsensus)}</Text>
        </View>
      </View>

      <View style={styles.mintFooter}>
        <Text style={[styles.mintAddr, monoNum]}>
          Mint: {mint.solanaMint.slice(0, 8)}…{mint.solanaMint.slice(-6)}
        </Text>
        <Text style={styles.mintMeta}>
          {mint.liquidityUsd
            ? `Pool ${formatUsd(mint.liquidityUsd, 0)}`
            : mint.volume24hUsd
              ? `24h Vol ${formatUsd(mint.volume24hUsd, 0)}`
              : 'No 24h DEX vol'}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  mintCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  mintCardSelected: {
    borderColor: colors.emerald,
    backgroundColor: '#0D1917',
  },
  mintTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  mintHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  rankTag: { color: colors.textMuted, fontSize: 12, fontWeight: '800' },
  mintSymbol: { color: colors.text, fontSize: 16, fontWeight: '900' },
  verdictPill: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    color: colors.textSecondary,
    backgroundColor: colors.surfaceElevated,
  },
  verdictBest: { color: colors.emerald, backgroundColor: colors.emeraldBg },
  verdictThin: { color: colors.crimson, backgroundColor: colors.crimsonBg },
  issuerName: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  mintPrice: { color: colors.text, fontSize: 16, fontWeight: '800' },
  mintBps: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  mintFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 8,
  },
  mintAddr: { color: colors.textMuted, fontSize: 11 },
  mintMeta: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
})
