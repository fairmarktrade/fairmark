import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type RankedSolanaMint } from '@/lib/api'

export function MintCard({
  mint,
  rank,
  selected,
  savingsPer100,
  onSelect,
  onCopyMint,
}: {
  mint: RankedSolanaMint
  rank: number
  selected: boolean
  savingsPer100?: number | null
  onSelect: () => void
  onCopyMint?: (mint: RankedSolanaMint) => void
}) {
  const isBest = mint.verdict === 'BEST_MINT'
  const isThin = mint.verdict === 'THIN_DEPTH' || (mint.bpsVsConsensus ?? 0) > 100
  const bpsColor =
    mint.bpsVsConsensus === null
      ? colors.textMuted
      : mint.bpsVsConsensus <= 25
        ? colors.emerald
        : mint.bpsVsConsensus > 100
          ? colors.crimson
          : colors.amber

  const selectedStyle = selected ? (isThin ? styles.mintCardSelectedRisk : styles.mintCardSelected) : undefined

  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.mintCard, selectedStyle]}
    >
      <View style={styles.mintTop}>
        <View style={styles.leftCol}>
          <View style={styles.mintHeaderRow}>
            <View style={[styles.radioDot, selected && (isThin ? styles.radioDotRisk : styles.radioDotActive)]} />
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
          {isBest && savingsPer100 && savingsPer100 >= 0.25 ? (
            <Text style={[styles.savingsHint, monoNum]}>
              Saves {formatUsd(savingsPer100, 2)} per $100 vs worst Solana mint
            </Text>
          ) : null}
        </View>
        <View style={styles.rightCol}>
          <Text style={[styles.mintPrice, monoNum]}>{formatUsd(mint.priceUsd, 2)}</Text>
          <Text style={[styles.mintBps, monoNum, { color: bpsColor }]}>{formatBps(mint.bpsVsConsensus)}</Text>
        </View>
      </View>

      <View style={styles.mintFooter}>
        <Pressable
          onPress={() => onCopyMint?.(mint)}
          disabled={!onCopyMint}
          accessibilityRole="button"
          accessibilityLabel={`Copy Solana mint address for ${mint.symbol}`}
          style={styles.addrChip}
        >
          <Text style={[styles.mintAddr, monoNum]}>
            Mint: {mint.solanaMint.slice(0, 8)}…{mint.solanaMint.slice(-6)}
          </Text>
          {onCopyMint ? <Text style={styles.copyHint}>COPY</Text> : null}
        </Pressable>
        <Text style={[styles.mintMeta, monoNum]}>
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
    borderColor: colors.hairline,
    borderRadius: radii.md,
    padding: 14,
    gap: 10,
  },
  mintCardSelected: {
    borderColor: colors.emeraldBorder,
    backgroundColor: '#0A1714',
  },
  mintCardSelectedRisk: {
    borderColor: colors.crimsonBorder,
    backgroundColor: '#1A0D12',
  },
  mintTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  leftCol: { flex: 1, gap: 3 },
  rightCol: { alignItems: 'flex-end', gap: 3 },
  mintHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.textMuted,
  },
  radioDotActive: { borderColor: colors.emerald, backgroundColor: colors.emerald },
  radioDotRisk: { borderColor: colors.crimson, backgroundColor: colors.crimson },
  rankTag: { color: colors.textMuted, fontSize: 12, fontWeight: '800' },
  mintSymbol: { color: colors.text, fontSize: 15, fontWeight: '900' },
  verdictPill: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
    color: colors.textSecondary,
    backgroundColor: colors.surfaceElevated,
  },
  verdictBest: { color: colors.emerald, backgroundColor: colors.emeraldBg },
  verdictThin: { color: colors.crimson, backgroundColor: colors.crimsonBg },
  issuerName: { color: colors.textSecondary, fontSize: 12 },
  savingsHint: { color: colors.emerald, fontSize: 11, fontWeight: '700', marginTop: 2 },
  mintPrice: { color: colors.text, fontSize: 16, fontWeight: '800' },
  mintBps: { fontSize: 12, fontWeight: '800' },
  mintFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 8,
  },
  addrChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mintAddr: { color: colors.textMuted, fontSize: 11 },
  copyHint: {
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  mintMeta: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
})
