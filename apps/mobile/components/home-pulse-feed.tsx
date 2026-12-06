import React, { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FlashValue } from '@/components/live-primitives'
import { colors, fonts, monoNum } from '@/constants/theme'
import { formatBps, formatUsd, type RwaMarketRow, type WidgetSummaryItem } from '@/lib/api'
import type { SpreadAlertRule } from '@/lib/storage'

type PulseTab = 'gaps' | 'movers' | 'watchlist'

export function HomePulseFeed({
  widestGaps,
  allGaps,
  markets,
  pinned,
  alerts,
  onOpenRwa,
  onRemoveAlert,
}: {
  widestGaps: WidgetSummaryItem[]
  allGaps?: WidgetSummaryItem[]
  markets: RwaMarketRow[]
  imageById?: Record<string, string | null>
  pinned: string[]
  alerts: SpreadAlertRule[]
  onOpenRwa: (id: string) => void
  onRemoveAlert: (rwaId: string) => void
}) {
  const [pulseTab, setPulseTab] = useState<PulseTab>('gaps')

  const topMovers = useMemo(
    () =>
      [...markets]
        .filter((m) => m.change24hPct !== null && m.priceUsd !== null)
        .sort((a, b) => Math.abs(b.change24hPct ?? 0) - Math.abs(a.change24hPct ?? 0))
        .slice(0, 6),
    [markets],
  )

  const summaryMap = useMemo(() => new Map((allGaps ?? widestGaps).map((it) => [it.id, it])), [allGaps, widestGaps])

  return (
    <View style={styles.section}>
      <View style={styles.tabsBar}>
        {(
          [
            { id: 'gaps', label: 'Widest Gaps' },
            { id: 'movers', label: 'Top Movers' },
            {
              id: 'watchlist',
              label: `Watchlist${pinned.length + alerts.length > 0 ? ` (${pinned.length + alerts.length})` : ''}`,
            },
          ] as const
        ).map((t) => {
          const active = pulseTab === t.id
          return (
            <Pressable
              key={t.id}
              onPress={() => setPulseTab(t.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </Pressable>
          )
        })}
      </View>

      {pulseTab === 'gaps' ? (
        <View>
          {widestGaps.map((g) => (
            <Pressable
              key={g.id}
              onPress={() => onOpenRwa(g.id)}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <Text style={styles.sym}>{g.symbol}</Text>
              <FlashValue
                numericValue={g.consensusMarkUsd}
                formatted={formatUsd(g.consensusMarkUsd, 2)}
                style={styles.price}
              />
              <Text style={[styles.metricRight, monoNum]}>
                {g.savingsPer100Usd && g.savingsPer100Usd >= 0.05
                  ? `Save $${g.savingsPer100Usd.toFixed(2)}`
                  : formatBps(g.bestMintBps)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : pulseTab === 'movers' ? (
        <View>
          {topMovers.map((m) => {
            const chg = m.change24hPct ?? 0
            const isUp = chg >= 0
            return (
              <Pressable
                key={m.id}
                onPress={() => onOpenRwa(m.id)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <Text style={styles.sym}>{m.symbol}</Text>
                <FlashValue numericValue={m.priceUsd} formatted={formatUsd(m.priceUsd, 2)} style={styles.price} />
                <Text style={[styles.metricRight, monoNum, { color: isUp ? colors.emerald : colors.crimson }]}>
                  {`${isUp ? '+' : ''}${chg.toFixed(2)}%`}
                </Text>
              </Pressable>
            )
          })}
        </View>
      ) : (
        <View>
          {pinned.map((rwaId) => {
            const live = summaryMap.get(rwaId)
            const sym = live?.symbol ?? rwaId.slice(0, 6).toUpperCase()
            return (
              <Pressable
                key={rwaId}
                onPress={() => onOpenRwa(rwaId)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <View style={styles.flex}>
                  <Text style={styles.sym}>{sym}</Text>
                  <Text style={styles.sub}>
                    {live?.bestMintSymbol ? `Widget · Best ${live.bestMintSymbol}` : 'Pinned to Android widget'}
                  </Text>
                </View>
                <View style={styles.rightStack}>
                  <Text style={[styles.priceRight, monoNum]}>
                    {live ? formatUsd(live.consensusMarkUsd, 2) : 'Open →'}
                  </Text>
                  {live ? (
                    <Text style={[styles.subBps, monoNum, { color: colors.emerald }]}>
                      {formatBps(live.bestMintBps)}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            )
          })}
          {alerts.map((al) => (
            <View key={`al-${al.rwaId}`} style={styles.row}>
              <Pressable onPress={() => onOpenRwa(al.rwaId)} style={styles.flex}>
                <Text style={styles.sym}>Alert · ${al.symbol}</Text>
                <Text style={styles.sub}>Trigger ≤ +{al.maxBpsPremium} bps</Text>
              </Pressable>
              <Pressable onPress={() => onRemoveAlert(al.rwaId)}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          ))}
          {pinned.length === 0 && alerts.length === 0 ? (
            <Text style={styles.emptyWatch}>Pin any asset or arm a spread alert from an asset view.</Text>
          ) : null}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { paddingTop: 4 },
  flex: { flex: 1 },
  tabsBar: {
    flexDirection: 'row',
    gap: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  tab: {
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.text,
  },
  tabText: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 14 },
  tabTextActive: { color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
    gap: 12,
  },
  rowPressed: { opacity: 0.65 },
  sym: { color: colors.text, fontFamily: fonts.display, fontSize: 15, width: 62 },
  price: { color: colors.text, fontFamily: fonts.mono, fontSize: 15, flex: 1 },
  metricRight: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 14 },
  sub: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12, marginTop: 2 },
  rightStack: { alignItems: 'flex-end', gap: 2 },
  priceRight: { color: colors.text, fontFamily: fonts.mono, fontSize: 14 },
  subBps: { fontFamily: fonts.mono, fontSize: 11 },
  removeText: { color: colors.crimson, fontFamily: fonts.sansSemi, fontSize: 12 },
  emptyWatch: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 13, paddingVertical: 16 },
})
