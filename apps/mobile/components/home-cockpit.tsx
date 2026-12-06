import React, { useMemo } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { HomePulseFeed } from '@/components/home-pulse-feed'
import { HomeSpotlightCard } from '@/components/home-spotlight-card'
import { FlashValue, LivePulseDot, SessionCountdown, SyncFreshness } from '@/components/live-primitives'
import { LiveTickerTape } from '@/components/live-ticker-tape'
import { colors, monoNum, radii } from '@/constants/theme'
import {
  formatSignedUsd,
  formatUsd,
  type MarketSessionStatus,
  type RwaMarketRow,
  type WalletRwasResponse,
  type WidgetSummaryItem,
} from '@/lib/api'
import type { SpreadAlertRule } from '@/lib/storage'

interface HomeCockpitProps {
  session?: MarketSessionStatus
  markets: RwaMarketRow[]
  summaryItems: WidgetSummaryItem[]
  imageById: Record<string, string | null>
  pinned: string[]
  alerts: SpreadAlertRule[]
  walletConnected: boolean
  walletData?: WalletRwasResponse
  clipboardHit: { text: string; rwaId: string; symbol: string } | null
  lastSyncedAt: number
  refreshing: boolean
  onRefresh: () => void
  onOpenRwa: (id: string) => void
  onOpenMarkets: (focusSearch?: boolean) => void
  onOpenSeeker: () => void
  onRemoveAlert: (rwaId: string) => void
}

export function HomeCockpit(props: HomeCockpitProps) {
  const {
    session,
    markets,
    summaryItems,
    imageById,
    pinned,
    alerts,
    walletConnected,
    walletData,
    clipboardHit,
    lastSyncedAt,
    refreshing,
    onRefresh,
    onOpenRwa,
    onOpenMarkets,
    onOpenSeeker,
    onRemoveAlert,
  } = props

  const isGap = session?.phase === 'WEEKEND_GAP' || session?.phase === 'DAILY_PAUSE'

  const total24hVol = useMemo(() => markets.reduce((sum, m) => sum + (m.volume24hUsd ?? 0), 0), [markets])

  const widestGaps = useMemo(
    () =>
      [...summaryItems].sort(
        (a, b) => (b.savingsPer100Usd ?? b.dispersionPct) - (a.savingsPer100Usd ?? a.dispersionPct),
      ),
    [summaryItems],
  )

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.emerald} />}
    >
      <LiveTickerTape summaryItems={summaryItems} markets={markets} onSelect={onOpenRwa} />

      <View style={styles.body}>
        {clipboardHit ? (
          <Pressable onPress={() => onOpenRwa(clipboardHit.rwaId)} style={styles.clipboardBanner}>
            <Text style={styles.clipboardTitle}>CLIPBOARD DETECTED · ${clipboardHit.symbol}</Text>
            <Text style={styles.clipboardSub} numberOfLines={1}>
              Reconcile “{clipboardHit.text}” across 70+ venues →
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.deskCard}>
          <View style={styles.telemetryRow}>
            <View style={styles.telemetryLeft}>
              <LivePulseDot color={isGap ? colors.amber : colors.emerald} size={6} />
              <Text style={[styles.phaseText, { color: isGap ? colors.amber : colors.emerald }]}>
                {(session?.label ?? 'Live Desk').toUpperCase()}
              </Text>
              <SessionCountdown session={session} />
            </View>
            <View style={styles.telemetryRight}>
              <Text style={styles.sol24}>SOL 24/7</Text>
              <SyncFreshness updatedAt={lastSyncedAt} />
            </View>
          </View>

          {walletConnected ? (
            <Pressable onPress={onOpenSeeker} style={styles.deskRow}>
              <View style={styles.flex}>
                <Text style={styles.deskKicker}>SOLANA HOLDINGS</Text>
                <FlashValue
                  numericValue={walletData?.totalValueUsd ?? 0}
                  formatted={formatUsd(walletData?.totalValueUsd ?? 0, 2)}
                  style={styles.deskTotal}
                />
                {walletData?.totalUnrealizedPnlUsd != null ? (
                  <Text
                    style={[
                      styles.deskSub,
                      monoNum,
                      { color: walletData.totalUnrealizedPnlUsd >= 0 ? colors.emerald : colors.crimson },
                    ]}
                  >
                    Unrealized PnL {formatSignedUsd(walletData.totalUnrealizedPnlUsd, 2)}
                  </Text>
                ) : null}
              </View>
              <View style={styles.deskBadges}>
                {walletData?.identity?.hasSgt ? <Text style={styles.sgtBadge}>SGT VERIFIED</Text> : null}
                <Text style={styles.deskArrow}>Pass →</Text>
              </View>
            </Pressable>
          ) : (
            <View style={styles.deskRow}>
              <View style={styles.flex}>
                <Text style={styles.deskKicker}>SOLANA TOKENIZED STOCKS · 24H VOL</Text>
                <Text style={[styles.deskTotal, monoNum]}>
                  {total24hVol > 0 ? formatUsd(total24hVol, 0) : 'Live Feed'}
                </Text>
                <Text style={styles.deskSubMuted}>
                  {markets.length || 80} RWAs tracked · compare mints before swapping
                </Text>
              </View>
              <Pressable onPress={onOpenSeeker} style={styles.connectPill}>
                <Text style={styles.connectPillText}>Connect</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.quickRow}>
            <Pressable onPress={() => onOpenMarkets(false)} style={styles.quickPill}>
              <Text style={styles.quickText}>All Markets ({markets.length || 80})</Text>
            </Pressable>
            <Pressable onPress={() => onOpenMarkets(true)} style={styles.quickPill}>
              <Text style={styles.quickText}>⌕ Search / Mint</Text>
            </Pressable>
            <Pressable onPress={onOpenSeeker} style={styles.quickPill}>
              <Text style={styles.quickText}>❖ Seeker Pass</Text>
            </Pressable>
          </View>
        </View>

        <HomeSpotlightCard items={widestGaps} imageById={imageById} onSelect={onOpenRwa} />

        <HomePulseFeed
          widestGaps={widestGaps}
          markets={markets}
          imageById={imageById}
          pinned={pinned}
          alerts={alerts}
          onOpenRwa={onOpenRwa}
          onRemoveAlert={onRemoveAlert}
        />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 24 },
  body: { paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  flex: { flex: 1 },
  clipboardBanner: {
    backgroundColor: colors.cyanBg,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  clipboardTitle: { color: colors.cyan, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  clipboardSub: { color: colors.text, fontSize: 12, fontWeight: '600' },
  deskCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.lg,
    padding: 14,
    gap: 12,
  },
  telemetryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  telemetryLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  telemetryRight: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  phaseText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  sol24: {
    color: colors.emerald,
    backgroundColor: colors.emeraldBg,
    fontSize: 9,
    fontWeight: '900',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  deskRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  deskKicker: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  deskTotal: { color: colors.text, fontSize: 28, fontWeight: '900', letterSpacing: -0.7, marginTop: 2 },
  deskSub: { fontSize: 11, fontWeight: '800', marginTop: 1 },
  deskSubMuted: { color: colors.textSecondary, fontSize: 11, marginTop: 2 },
  deskBadges: { alignItems: 'flex-end', gap: 6 },
  sgtBadge: {
    color: colors.emerald,
    backgroundColor: colors.emeraldBg,
    fontSize: 9,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  deskArrow: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  connectPill: {
    backgroundColor: colors.emerald,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  connectPillText: { color: colors.emeraldInk, fontSize: 12, fontWeight: '900' },
  quickRow: { flexDirection: 'row', gap: 7 },
  quickPill: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.pill,
    paddingVertical: 8,
    alignItems: 'center',
  },
  quickText: { color: colors.text, fontSize: 11, fontWeight: '700' },
})
