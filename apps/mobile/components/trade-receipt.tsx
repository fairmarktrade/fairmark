import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, monoNum, radii } from '@/constants/theme'
import { formatBps, formatSecuritySummary, formatUsd, type RankedSolanaMint, type SwapQuoteResponse } from '@/lib/api'

interface TradeReceiptProps {
  activeMint: RankedSolanaMint
  payLabel: string
  notionalUsd: number
  isOverpriced: boolean
  slippageBps: number
  quoteLoading: boolean
  quoteData?: SwapQuoteResponse
  savingsUsd: number | null
  onCycleSlippage: () => void
}

export function TradeReceipt(props: TradeReceiptProps) {
  const { activeMint, payLabel, notionalUsd, isOverpriced, slippageBps, quoteLoading, quoteData, savingsUsd } = props
  const impactPct = quoteData ? Number(quoteData.priceImpactPct) * 100 : null
  const securitySummary = formatSecuritySummary(activeMint.security)
  const estShares = activeMint.priceUsd && activeMint.priceUsd > 0 ? notionalUsd / activeMint.priceUsd : null

  return (
    <>
      <View style={styles.swapPairBox}>
        <View style={styles.swapHalf}>
          <Text style={styles.swapHalfLabel}>YOU PAY</Text>
          <Text style={[styles.swapHalfVal, monoNum]}>{payLabel}</Text>
        </View>
        <Text style={styles.swapArrow}>→</Text>
        <View style={[styles.swapHalf, { alignItems: 'flex-end' }]}>
          <Text style={styles.swapHalfLabel}>EST. RECEIVE</Text>
          <Text style={[styles.swapHalfVal, monoNum, { color: colors.emerald }]}>
            {estShares !== null ? `≈ ${estShares.toFixed(4)} ${activeMint.symbol}` : '—'}
          </Text>
        </View>
      </View>

      <View style={styles.receiptBox}>
        <View style={styles.line}>
          <Text style={styles.lineKey}>Jupiter Route</Text>
          <Text style={[styles.lineVal, monoNum]} numberOfLines={1}>
            {quoteLoading
              ? 'Fetching quote...'
              : quoteData
                ? quoteData.routeLabels.join(' → ') || 'Jupiter Direct'
                : 'Unavailable'}
          </Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.lineKey}>Consensus Delta</Text>
          <Text style={[styles.lineVal, monoNum, { color: isOverpriced ? colors.crimson : colors.emerald }]}>
            {formatBps(activeMint.bpsVsConsensus)}
          </Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.lineKey}>Price Impact</Text>
          <Text
            style={[
              styles.lineVal,
              monoNum,
              {
                color:
                  impactPct !== null && impactPct > 2
                    ? colors.crimson
                    : impactPct !== null && impactPct > 1
                      ? colors.amber
                      : colors.text,
              },
            ]}
          >
            {impactPct !== null ? `${impactPct.toFixed(2)}%` : '—'}
          </Text>
        </View>
        <Pressable onPress={props.onCycleSlippage} style={styles.line}>
          <Text style={styles.lineKey}>Slippage Guard (tap)</Text>
          <Text style={[styles.lineVal, monoNum, { color: colors.cyan }]}>Auto {(slippageBps / 100).toFixed(1)}%</Text>
        </Pressable>
        {securitySummary ? (
          <View style={styles.line}>
            <Text style={styles.lineKey}>Token Safety</Text>
            <Text
              style={[
                styles.lineVal,
                monoNum,
                { color: activeMint.security?.freezeAuthorityActive ? colors.amber : colors.emerald },
              ]}
            >
              {securitySummary}
            </Text>
          </View>
        ) : null}
        {!isOverpriced && savingsUsd !== null && savingsUsd >= 0.05 ? (
          <View style={[styles.line, styles.savingsLine]}>
            <Text style={styles.savingsKey}>Est. Savings vs Worst Mint</Text>
            <Text style={[styles.savingsVal, monoNum]}>+{formatUsd(savingsUsd, 2)}</Text>
          </View>
        ) : null}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  swapPairBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  swapHalf: { gap: 2 },
  swapHalfLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  swapHalfVal: { color: colors.text, fontSize: 15, fontWeight: '900' },
  swapArrow: { color: colors.textMuted, fontSize: 16, fontWeight: '700' },
  receiptBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 14,
    gap: 9,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  lineKey: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  lineVal: { color: colors.text, fontSize: 12, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
  savingsLine: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 9,
    marginTop: 2,
  },
  savingsKey: { color: colors.emerald, fontSize: 12, fontWeight: '800' },
  savingsVal: { color: colors.emerald, fontSize: 13, fontWeight: '900' },
})
