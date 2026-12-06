import React, { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FlashValue } from '@/components/live-primitives'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, monoNum, radii } from '@/constants/theme'
import { formatBps, formatUsd, type RwaMarketRow, type WidgetSummaryItem } from '@/lib/api'
import type { SpreadAlertRule } from '@/lib/storage'

type PulseTab = 'gaps' | 'movers' | 'watchlist'

export function HomePulseFeed({
  widestGaps,
  markets,
  imageById,
  pinned,
  alerts,
  onOpenRwa,
  onRemoveAlert,
}: {
  widestGaps: WidgetSummaryItem[]
  markets: RwaMarketRow[]
  imageById: Record<string, string | null>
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

  const maxMoverAbs = useMemo(() => Math.max(1, ...topMovers.map((m) => Math.abs(m.change24hPct ?? 0))), [topMovers])
  const summaryMap = useMemo(() => new Map(widestGaps.map((it) => [it.id, it])), [widestGaps])

  return (
    <View style={styles.pulseSection}>
      <View style={styles.segRow}>
        {(
          [
            { id: 'gaps', label: 'Widest Gaps' },
            { id: 'movers', label: 'Top Movers' },
            { id: 'watchlist', label: `Watchlist (${pinned.length + alerts.length})` },
          ] as const
        ).map((t) => {
          const active = pulseTab === t.id
          return (
            <Pressable
              key={t.id}
              onPress={() => setPulseTab(t.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.segPill, active && styles.segPillActive]}
            >
              <Text style={[styles.segText, active && styles.segTextActive]}>{t.label}</Text>
            </Pressable>
          )
        })}
      </View>

      {pulseTab === 'gaps' ? (
        <View style={styles.feedCard}>
          {widestGaps.map((g, idx) => {
            const good = g.bestMintBps !== null && g.bestMintBps <= 25
            return (
              <Pressable
                key={g.id}
                onPress={() => onOpenRwa(g.id)}
                style={({ pressed }) => [styles.feedRow, idx === 0 && styles.feedRowFirst, pressed && styles.pressed]}
              >
                <TokenAvatar uri={g.image ?? imageById[g.id]} symbol={g.symbol} size={34} />
                <View style={styles.flex}>
                  <Text style={styles.rowSym}>{g.symbol}</Text>
                  <Text style={styles.rowSub} numberOfLines={1}>
                    Best {g.bestMintSymbol ?? '—'} · {g.venueCount} venues
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <FlashValue
                    numericValue={g.consensusMarkUsd}
                    formatted={formatUsd(g.consensusMarkUsd, 2)}
                    style={styles.rowPrice}
                  />
                  <Text style={[styles.rowBadge, monoNum, { color: good ? colors.emerald : colors.amber }]}>
                    {g.savingsPer100Usd && g.savingsPer100Usd >= 0.05
                      ? `Save $${g.savingsPer100Usd.toFixed(2)}/$100`
                      : formatBps(g.bestMintBps)}
                  </Text>
                </View>
              </Pressable>
            )
          })}
        </View>
      ) : pulseTab === 'movers' ? (
        <View style={styles.feedCard}>
          {topMovers.map((m, idx) => {
            const chg = m.change24hPct ?? 0
            const isUp = chg >= 0
            const barPct = Math.max(12, Math.min(100, Math.round((Math.abs(chg) / maxMoverAbs) * 100)))
            return (
              <Pressable
                key={m.id}
                onPress={() => onOpenRwa(m.id)}
                style={({ pressed }) => [styles.feedRow, idx === 0 && styles.feedRowFirst, pressed && styles.pressed]}
              >
                <TokenAvatar uri={m.image} symbol={m.symbol} size={34} />
                <View style={styles.flex}>
                  <Text style={styles.rowSym}>{m.symbol}</Text>
                  <View style={styles.momTrack}>
                    <View
                      style={[
                        styles.momFill,
                        { width: `${barPct}%`, backgroundColor: isUp ? colors.emerald : colors.crimson },
                      ]}
                    />
                  </View>
                </View>
                <View style={styles.rowRight}>
                  <FlashValue numericValue={m.priceUsd} formatted={formatUsd(m.priceUsd, 2)} style={styles.rowPrice} />
                  <Text style={[styles.rowBadge, monoNum, { color: isUp ? colors.emerald : colors.crimson }]}>
                    {`${isUp ? '+' : ''}${chg.toFixed(2)}%`}
                  </Text>
                </View>
              </Pressable>
            )
          })}
        </View>
      ) : (
        <View style={styles.feedCard}>
          {pinned.map((rwaId, idx) => {
            const live = summaryMap.get(rwaId)
            const sym = live?.symbol ?? rwaId.slice(0, 6).toUpperCase()
            return (
              <Pressable
                key={rwaId}
                onPress={() => onOpenRwa(rwaId)}
                style={({ pressed }) => [styles.feedRow, idx === 0 && styles.feedRowFirst, pressed && styles.pressed]}
              >
                <TokenAvatar uri={live?.image ?? imageById[rwaId]} symbol={sym} size={34} />
                <View style={styles.flex}>
                  <Text style={styles.rowSym}>{sym}</Text>
                  <Text style={styles.rowSub}>
                    {live?.bestMintSymbol ? `Widget · Best ${live.bestMintSymbol}` : 'Pinned to Android widget'}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={[styles.rowPrice, monoNum]}>
                    {live ? formatUsd(live.consensusMarkUsd, 2) : 'Open →'}
                  </Text>
                  {live ? (
                    <Text
                      style={[
                        styles.rowBadge,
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
          })}
          {alerts.map((al) => (
            <View key={`al-${al.rwaId}`} style={styles.feedRow}>
              <Pressable onPress={() => onOpenRwa(al.rwaId)} style={styles.flex}>
                <Text style={styles.rowSym}>Alert · ${al.symbol}</Text>
                <Text style={styles.rowSub}>Trigger ≤ +{al.maxBpsPremium} bps vs consensus</Text>
              </Pressable>
              <Pressable onPress={() => onRemoveAlert(al.rwaId)} style={styles.removeBtn}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          ))}
          {pinned.length === 0 && alerts.length === 0 ? (
            <Text style={styles.emptyWatch}>Pin any asset or arm a spread alert from an asset terminal.</Text>
          ) : null}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pulseSection: { gap: 10 },
  segRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.hairline,
    gap: 3,
  },
  segPill: { flex: 1, paddingVertical: 8, borderRadius: radii.pill, alignItems: 'center' },
  segPillActive: { backgroundColor: colors.surfaceElevated },
  segText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  segTextActive: { color: colors.text, fontWeight: '800' },
  feedCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  feedRowFirst: { borderTopWidth: 0 },
  pressed: { backgroundColor: colors.surfaceElevated },
  rowSym: { color: colors.text, fontSize: 14, fontWeight: '800' },
  rowSub: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  rowPrice: { color: colors.text, fontSize: 14, fontWeight: '800' },
  rowBadge: { fontSize: 11, fontWeight: '800' },
  momTrack: {
    height: 4,
    width: '78%',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 5,
  },
  momFill: { height: 4, borderRadius: 2 },
  removeBtn: {
    backgroundColor: colors.crimsonBg,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  removeText: { color: colors.crimson, fontSize: 11, fontWeight: '800' },
  emptyWatch: { color: colors.textSecondary, fontSize: 12, padding: 14 },
})
