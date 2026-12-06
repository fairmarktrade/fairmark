import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type RankedSolanaMint } from '@/lib/api'

export function MintCard({
  mint,
  rank,
  selected,
  savingsPer100,
  maxLiquidityUsd,
  onSelect,
  onCopyMint,
}: {
  mint: RankedSolanaMint
  rank: number
  selected: boolean
  savingsPer100?: number | null
  maxLiquidityUsd?: number | null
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
  const sec = mint.security
  const gtInt = sec?.gtScore != null ? Math.round(sec.gtScore) : null
  const gtColor =
    gtInt == null ? colors.textSecondary : gtInt >= 75 ? colors.emerald : gtInt >= 50 ? colors.amber : colors.crimson
  const gtBg =
    gtInt == null
      ? colors.surfaceElevated
      : gtInt >= 75
        ? colors.emeraldBg
        : gtInt >= 50
          ? colors.amberBg
          : colors.crimsonBg

  const depthPct =
    mint.liquidityUsd && maxLiquidityUsd && maxLiquidityUsd > 0
      ? Math.max(4, Math.min(100, Math.round((mint.liquidityUsd / maxLiquidityUsd) * 100)))
      : 0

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

      {sec &&
      (sec.gtScore !== null ||
        sec.freezeAuthorityActive !== null ||
        sec.mintAuthorityActive !== null ||
        (sec.top10HolderPct !== null && sec.top10HolderPct >= 80)) ? (
        <View style={styles.safetyRow}>
          {sec.gtScore !== null ? (
            <Text style={[styles.safetyPill, monoNum, { color: gtColor, backgroundColor: gtBg }]}>
              GT {Math.round(sec.gtScore)}
            </Text>
          ) : null}
          {sec.freezeAuthorityActive === true ? (
            <Text style={[styles.safetyPill, styles.safetyWarn]}>Freeze Auth</Text>
          ) : sec.freezeAuthorityActive === false ? (
            <Text style={[styles.safetyPill, styles.safetyOk]}>No Freeze</Text>
          ) : null}
          {sec.mintAuthorityActive === true ? (
            <Text style={[styles.safetyPill, styles.safetyWarn]}>Mint Auth</Text>
          ) : sec.mintAuthorityActive === false ? (
            <Text style={[styles.safetyPill, styles.safetyOk]}>Mint Revoked</Text>
          ) : null}
          {sec.top10HolderPct !== null && sec.top10HolderPct >= 80 ? (
            <Text
              style={[styles.safetyPill, monoNum, sec.top10HolderPct >= 90 ? styles.safetyDanger : styles.safetyWarn]}
            >
              Top10 {Math.round(sec.top10HolderPct)}%
            </Text>
          ) : null}
          {sec.holdersCount !== null ? (
            <Text style={[styles.holdersText, monoNum]}>{sec.holdersCount.toLocaleString()} holders</Text>
          ) : null}
        </View>
      ) : null}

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
      {depthPct > 0 ? (
        <View style={styles.depthTrack}>
          <View
            style={[
              styles.depthFill,
              { width: `${depthPct}%`, backgroundColor: isBest ? colors.emerald : colors.cyan },
            ]}
          />
        </View>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  mintCard: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    padding: 15,
    gap: 10,
  },
  mintCardSelected: {
    borderColor: colors.emeraldBorder,
    backgroundColor: colors.surfaceElevated,
  },
  mintCardSelectedRisk: {
    borderColor: colors.crimsonBorder,
    backgroundColor: '#160E10',
  },
  mintTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  leftCol: { flex: 1, gap: 3 },
  rightCol: { alignItems: 'flex-end', gap: 3 },
  mintHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
  },
  radioDotActive: { borderColor: colors.emerald, backgroundColor: colors.emerald },
  radioDotRisk: { borderColor: colors.crimson, backgroundColor: colors.crimson },
  rankTag: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 11 },
  mintSymbol: { color: colors.text, fontFamily: fonts.display, fontSize: 16 },
  verdictPill: {
    fontFamily: fonts.sansBold,
    fontSize: 9,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    overflow: 'hidden',
    color: colors.textSecondary,
    backgroundColor: colors.surfaceInteractive,
    letterSpacing: 0.3,
  },
  verdictBest: { color: colors.emeraldInk, backgroundColor: colors.emerald },
  verdictThin: { color: colors.crimson, backgroundColor: colors.crimsonBg },
  issuerName: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12 },
  savingsHint: { color: colors.emerald, fontFamily: fonts.mono, fontSize: 11, marginTop: 2 },
  mintPrice: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 16 },
  mintBps: { fontFamily: fonts.mono, fontSize: 12 },
  safetyRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  safetyPill: {
    fontFamily: fonts.mono,
    fontSize: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  safetyOk: { color: colors.emerald, backgroundColor: colors.emeraldBg },
  safetyWarn: { color: colors.amber, backgroundColor: colors.amberBg },
  safetyDanger: { color: colors.crimson, backgroundColor: colors.crimsonBg },
  holdersText: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 10, marginLeft: 'auto' },
  depthTrack: {
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.surfaceInteractive,
    overflow: 'hidden',
  },
  depthFill: { height: 2, borderRadius: 1, opacity: 0.85 },
  mintFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
    paddingTop: 9,
  },
  addrChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mintAddr: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 10 },
  copyHint: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontSize: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  mintMeta: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
})
