import React, { useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { HomePulseFeed } from '@/components/home-pulse-feed'
import { HomeSpotlightCard } from '@/components/home-spotlight-card'
import { FlashValue, SyncFreshness } from '@/components/live-primitives'
import { LiveTickerTape } from '@/components/live-ticker-tape'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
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
    onOpenSeeker,
    onRemoveAlert,
  } = props

  const [spotlightId, setSpotlightId] = useState<string | null>(null)
  const total24hVol = useMemo(() => markets.reduce((sum, m) => sum + (m.volume24hUsd ?? 0), 0), [markets])

  const widestGaps = useMemo(
    () =>
      [...summaryItems].sort(
        (a, b) => (b.savingsPer100Usd ?? b.dispersionPct) - (a.savingsPer100Usd ?? a.dispersionPct),
      ),
    [summaryItems],
  )

  const activeSpotlightId = spotlightId ?? widestGaps[0]?.id ?? null
  const feedGaps = useMemo(() => {
    const others = widestGaps.filter((g) => g.id !== activeSpotlightId)
    return others.length > 0 ? others : widestGaps
  }, [widestGaps, activeSpotlightId])

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
    >
      <LiveTickerTape summaryItems={summaryItems} markets={markets} onSelect={onOpenRwa} />

      <View style={styles.body}>
        {clipboardHit ? (
          <Pressable onPress={() => onOpenRwa(clipboardHit.rwaId)} style={styles.clipboardBanner}>
            <Text style={styles.clipboardTitle}>CLIPBOARD · ${clipboardHit.symbol}</Text>
            <Text style={styles.clipboardSub} numberOfLines={1}>
              Reconcile “{clipboardHit.text}” across 70+ venues →
            </Text>
          </Pressable>
        ) : null}

        {walletConnected ? (
          <Pressable onPress={onOpenSeeker} style={styles.portfolioHero}>
            <View style={styles.kickerRow}>
              <Text style={styles.kicker}>SOLANA PORTFOLIO</Text>
              <SyncFreshness updatedAt={lastSyncedAt} />
            </View>
            <FlashValue
              numericValue={walletData?.totalValueUsd ?? 0}
              formatted={formatUsd(walletData?.totalValueUsd ?? 0, 2)}
              style={styles.heroAmount}
            />
            <Text style={[styles.subLine, monoNum]}>
              {walletData?.totalUnrealizedPnlUsd != null
                ? `${formatSignedUsd(walletData.totalUnrealizedPnlUsd, 2)} · `
                : ''}
              {walletData?.identity?.hasSgt ? 'SGT Verified' : 'Seeker Pass'}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.portfolioHero}>
            <View style={styles.kickerRow}>
              <Text style={styles.kicker}>SOLANA RWA VOLUME · 24H</Text>
              <SyncFreshness updatedAt={lastSyncedAt} />
            </View>
            <View style={styles.disconnectedRow}>
              <Text style={[styles.heroAmount, monoNum]}>
                {total24hVol > 0 ? formatUsd(total24hVol, 0) : 'Live Desk'}
              </Text>
              <Pressable onPress={onOpenSeeker} style={styles.connectBtn}>
                <Text style={styles.connectBtnText}>Connect</Text>
              </Pressable>
            </View>
            <Text style={styles.subLine}>{markets.length || 80} tokenized stocks tracked · 24/7 Solana pricing</Text>
          </View>
        )}

        <HomeSpotlightCard
          items={widestGaps}
          activeId={activeSpotlightId}
          onSelectActiveId={setSpotlightId}
          imageById={imageById}
          onSelect={onOpenRwa}
        />

        <HomePulseFeed
          widestGaps={feedGaps}
          allGaps={widestGaps}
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
  scroll: { paddingBottom: 22 },
  body: { paddingHorizontal: 18, paddingTop: 12, gap: 16 },
  clipboardBanner: {
    borderLeftWidth: 2,
    borderLeftColor: colors.emerald,
    paddingLeft: 12,
    paddingVertical: 4,
    gap: 2,
  },
  clipboardTitle: { color: colors.emerald, fontFamily: fonts.monoBold, fontSize: 10, letterSpacing: 0.7 },
  clipboardSub: { color: colors.text, fontFamily: fonts.sansMed, fontSize: 13 },
  portfolioHero: { gap: 4 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 11, letterSpacing: 1.1 },
  disconnectedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heroAmount: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 42,
    letterSpacing: -1.4,
  },
  subLine: { color: colors.textSecondary, fontFamily: fonts.sansMed, fontSize: 13, marginTop: 2 },
  connectBtn: {
    backgroundColor: colors.ctaBg,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  connectBtnText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 13 },
})
