import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type RankedSolanaMint } from '@/lib/api'

interface SpreadRulerProps {
  consensusMarkUsd: number
  minVenueUsd: number | null
  maxVenueUsd: number | null
  solanaMints: RankedSolanaMint[]
}

function clampPct(value: number, low: number, high: number): number {
  if (high <= low) return 50
  const pct = ((value - low) / (high - low)) * 100
  return Math.max(3, Math.min(97, pct))
}

export function SpreadRuler({ consensusMarkUsd, minVenueUsd, maxVenueUsd, solanaMints }: SpreadRulerProps) {
  const pricedMints = solanaMints.filter((m) => m.priceUsd !== null && Number.isFinite(m.priceUsd))
  const allValues = [
    consensusMarkUsd,
    ...(minVenueUsd !== null ? [minVenueUsd] : []),
    ...(maxVenueUsd !== null ? [maxVenueUsd] : []),
    ...pricedMints.map((m) => m.priceUsd as number),
  ]

  const minVal = Math.min(...allValues)
  const maxVal = Math.max(...allValues)
  const rawSpan = maxVal - minVal
  const minSpan = Math.max(consensusMarkUsd * 0.006, 0.05)
  const halfSpan = Math.max(rawSpan * 0.58, minSpan / 2)
  const center = rawSpan < minSpan * 0.25 ? consensusMarkUsd : (minVal + maxVal) / 2
  const domainLow = center - halfSpan
  const domainHigh = center + halfSpan

  const consensusLeft = clampPct(consensusMarkUsd, domainLow, domainHigh)
  const venueLowLeft = minVenueUsd !== null ? clampPct(minVenueUsd, domainLow, domainHigh) : consensusLeft
  const venueHighLeft = maxVenueUsd !== null ? clampPct(maxVenueUsd, domainLow, domainHigh) : consensusLeft
  const bestMint = pricedMints[0] ?? null
  const worstMint =
    pricedMints.length > 1
      ? [...pricedMints].sort((a, b) => (b.bpsVsConsensus ?? -9999) - (a.bpsVsConsensus ?? -9999))[0]
      : null
  const showWorst = worstMint && bestMint && worstMint.solanaMint !== bestMint.solanaMint

  return (
    <View style={styles.wrap} accessibilityLabel="Consensus spread ruler">
      <View style={styles.headerRow}>
        <Text style={styles.kicker}>PRICE SPECTRUM</Text>
        <Text style={[styles.rangeLabel, monoNum]}>
          {formatUsd(minVal, 2)} – {formatUsd(maxVal, 2)}
        </Text>
      </View>

      <View style={styles.trackWrap}>
        <View style={styles.track} />
        <View
          style={[
            styles.venueBand,
            {
              left: `${Math.min(venueLowLeft, venueHighLeft)}%`,
              width: `${Math.max(2, Math.abs(venueHighLeft - venueLowLeft))}%`,
            },
          ]}
        />
        <View style={[styles.consensusNeedle, { left: `${consensusLeft}%` }]} />

        {showWorst && worstMint.priceUsd !== null ? (
          <View
            style={[
              styles.mintDot,
              styles.worstDot,
              { left: `${clampPct(worstMint.priceUsd, domainLow, domainHigh)}%` },
            ]}
          />
        ) : null}

        {bestMint && bestMint.priceUsd !== null ? (
          <View
            style={[styles.mintDot, styles.bestDot, { left: `${clampPct(bestMint.priceUsd, domainLow, domainHigh)}%` }]}
          />
        ) : null}
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: colors.text }]} />
          <Text style={[styles.legendText, monoNum]}>Mark {formatUsd(consensusMarkUsd, 2)}</Text>
        </View>
        {bestMint ? (
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: colors.emerald }]} />
            <Text style={[styles.legendText, monoNum, { color: colors.emerald }]}>
              {bestMint.symbol} {formatBps(bestMint.bpsVsConsensus)}
            </Text>
          </View>
        ) : null}
        {showWorst ? (
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: colors.crimson }]} />
            <Text style={[styles.legendText, monoNum, { color: colors.crimson }]}>
              {worstMint.symbol} {formatBps(worstMint.bpsVsConsensus)}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 8, paddingTop: 4 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 10, letterSpacing: 0.8 },
  rangeLabel: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
  trackWrap: { height: 22, justifyContent: 'center', position: 'relative' },
  track: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceInteractive,
  },
  venueBand: {
    position: 'absolute',
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.amberBg,
    borderWidth: 1,
    borderColor: colors.amberBorder,
  },
  consensusNeedle: {
    position: 'absolute',
    width: 2,
    height: 18,
    marginLeft: -1,
    borderRadius: 1,
    backgroundColor: colors.text,
  },
  mintDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    borderWidth: 2,
    borderColor: colors.bg,
  },
  bestDot: { backgroundColor: colors.emerald },
  worstDot: { backgroundColor: colors.crimson },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 7, height: 7, borderRadius: 4 },
  legendText: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
})
