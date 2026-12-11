import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import {
  describePreflight,
  formatBps,
  formatSecuritySummary,
  formatUsd,
  type PreflightResult,
  type RankedSolanaMint,
  type SwapQuoteResponse,
} from '@/lib/api'

interface TradeReceiptProps {
  activeMint: RankedSolanaMint
  payLabel: string
  notionalUsd: number
  isOverpriced: boolean
  slippageBps: number
  quoteLoading: boolean
  quoteData?: SwapQuoteResponse
  savingsUsd: number | null
  preflight?: PreflightResult | null
  onCycleSlippage: () => void
}

export function TradeReceipt(props: TradeReceiptProps) {
  const { activeMint, payLabel, notionalUsd, isOverpriced, slippageBps, quoteLoading, quoteData, savingsUsd } = props
  const preflight = describePreflight(props.preflight)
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
        {preflight ? (
          <View style={[styles.line, styles.preflightLine]}>
            <Text style={styles.lineKey}>Preflight {preflight.sizeLabel}</Text>
            <Text
              style={[
                styles.lineVal,
                monoNum,
                {
                  color:
                    preflight.tone === 'ok'
                      ? colors.emerald
                      : preflight.tone === 'warn'
                        ? colors.amber
                        : colors.crimson,
                },
              ]}
              numberOfLines={2}
            >
              {preflight.decision} · {preflight.reason}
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
  swapHalfLabel: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 9, letterSpacing: 0.7 },
  swapHalfVal: { color: colors.text, fontFamily: fonts.display, fontSize: 16 },
  swapArrow: { color: colors.textMuted, fontSize: 15 },
  receiptBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: 14,
    gap: 10,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  lineKey: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12 },
  lineVal: { color: colors.text, fontFamily: fonts.mono, fontSize: 12, flexShrink: 1, textAlign: 'right' },
  savingsLine: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
    paddingTop: 10,
    marginTop: 2,
  },
  preflightLine: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
    paddingTop: 10,
    marginTop: 2,
  },
  savingsKey: { color: colors.emerald, fontFamily: fonts.sansSemi, fontSize: 12 },
  savingsVal: { color: colors.emerald, fontFamily: fonts.monoBold, fontSize: 13 },
})
