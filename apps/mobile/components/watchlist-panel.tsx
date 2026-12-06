import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type WidgetSummaryItem } from '@/lib/api'
import type { SpreadAlertRule } from '@/lib/storage'

export function WatchlistPanel({
  pinned,
  summaryItems,
  imageById,
  alerts,
  onOpenRwa,
  onRemoveAlert,
  onBrowseMarkets,
}: {
  pinned: string[]
  summaryItems: WidgetSummaryItem[]
  imageById: Record<string, string | null>
  alerts: SpreadAlertRule[]
  onOpenRwa: (id: string) => void
  onRemoveAlert: (rwaId: string) => void
  onBrowseMarkets: () => void
}) {
  const summaryMap = new Map(summaryItems.map((it) => [it.id, it]))

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.kicker}>HOME WIDGET PINS ({pinned.length})</Text>
          <Text style={styles.sub}>Synced to Android widget</Text>
        </View>

        {pinned.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No tickers pinned yet</Text>
            <Text style={styles.emptyBody}>
              Pin up to 6 tokenized stocks to track Global Consensus vs Best Solana Mint on your Seeker home screen.
            </Text>
            <Pressable onPress={onBrowseMarkets} style={styles.ctaPill}>
              <Text style={styles.ctaText}>Browse Markets</Text>
            </Pressable>
          </View>
        ) : (
          pinned.map((rwaId) => {
            const live = summaryMap.get(rwaId)
            const sym = live?.symbol ?? rwaId.slice(0, 6).toUpperCase()
            return (
              <Pressable
                key={rwaId}
                onPress={() => onOpenRwa(rwaId)}
                style={({ pressed }) => [styles.pinRow, pressed && styles.pressed]}
              >
                <TokenAvatar uri={imageById[rwaId]} symbol={sym} size={36} />
                <View style={styles.rowBody}>
                  <Text style={styles.sym}>{sym}</Text>
                  <Text style={styles.meta}>
                    {live?.bestMintSymbol
                      ? `Best: ${live.bestMintSymbol} · ${live.venueCount} venues`
                      : 'Tap to reconcile live Solana mints'}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={[styles.price, monoNum]}>{live ? formatUsd(live.consensusMarkUsd, 2) : 'Open'}</Text>
                  {live ? (
                    <Text
                      style={[
                        styles.bps,
                        monoNum,
                        { color: (live.bestMintBps ?? 999) <= 25 ? colors.emerald : colors.amber },
                      ]}
                    >
                      {formatBps(live.bestMintBps)}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            )
          })
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.kicker}>SPREAD ALERTS ({alerts.length})</Text>
        {alerts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No spread alerts armed</Text>
            <Text style={styles.emptyBody}>
              Tap the alert icon on any asset terminal to flag when a liquid Solana mint trades within +25 bps of global
              consensus.
            </Text>
          </View>
        ) : (
          alerts.map((al) => (
            <View key={al.rwaId} style={styles.alertRow}>
              <Pressable onPress={() => onOpenRwa(al.rwaId)} style={styles.rowBody}>
                <Text style={styles.sym}>${al.symbol}</Text>
                <Text style={styles.meta}>Trigger at ≤ +{al.maxBpsPremium} bps vs global consensus</Text>
              </Pressable>
              <Pressable
                onPress={() => onRemoveAlert(al.rwaId)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${al.symbol} spread alert`}
                style={styles.removeBtn}
              >
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24, gap: 20 },
  section: { gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { color: colors.textMuted, fontFamily: fonts.monoBold, fontSize: 10, letterSpacing: 1.0 },
  sub: { color: colors.textMuted, fontFamily: fonts.sans, fontSize: 11 },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
    paddingVertical: 13,
    gap: 12,
  },
  pressed: { backgroundColor: colors.surface },
  rowBody: { flex: 1, gap: 2 },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  sym: { color: colors.text, fontFamily: fonts.display, fontSize: 15 },
  meta: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12 },
  price: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 14 },
  bps: { fontFamily: fonts.monoBold, fontSize: 11 },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
    paddingVertical: 13,
    gap: 10,
  },
  removeBtn: {
    backgroundColor: colors.crimsonBg,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  removeText: { color: colors.crimson, fontFamily: fonts.sansSemi, fontSize: 11 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.md,
    padding: 16,
    gap: 8,
    alignItems: 'flex-start',
  },
  emptyTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 15 },
  emptyBody: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 13, lineHeight: 18 },
  ctaPill: {
    marginTop: 4,
    backgroundColor: colors.ctaBg,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  ctaText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 12 },
})
