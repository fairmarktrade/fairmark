import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CoinGeckoBadge } from '@/components/coingecko-badge'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatBps, type RankedSolanaMint } from '@/lib/api'

export function StickyTradeDock({
  symbol,
  clusterLabel,
  activeMint,
  coingeckoMode,
  onPressTrade,
}: {
  symbol: string
  clusterLabel: string
  activeMint: RankedSolanaMint | null
  coingeckoMode?: string
  onPressTrade: () => void
}) {
  const isRisky =
    Boolean(activeMint) && (activeMint!.verdict === 'THIN_DEPTH' || (activeMint!.bpsVsConsensus ?? 0) > 100)

  return (
    <View style={styles.stickyDock}>
      <View style={styles.dockRow}>
        <View style={styles.dockMeta}>
          <Text style={styles.dockMint} numberOfLines={1}>
            {activeMint ? `${activeMint.symbol} · ${activeMint.issuerName}` : `${symbol} Proof`}
          </Text>
          <Text style={[styles.dockBps, monoNum, { color: isRisky ? colors.crimson : colors.emerald }]}>
            {activeMint
              ? isRisky
                ? `${formatBps(activeMint.bpsVsConsensus)} · High cost`
                : `${formatBps(activeMint.bpsVsConsensus)} vs consensus`
              : `${clusterLabel} attestation`}
          </Text>
        </View>

        <Pressable
          onPress={onPressTrade}
          accessibilityRole="button"
          accessibilityLabel="Open Seed Vault trade ticket"
          style={[styles.tradeBtn, isRisky && styles.tradeBtnRisk]}
        >
          <Text style={styles.tradeBtnText}>
            {isRisky ? 'Review Risk' : activeMint ? `Trade ${activeMint.symbol}` : 'Stamp Proof'}
          </Text>
        </Pressable>
      </View>
      <CoinGeckoBadge mode={coingeckoMode} compact />
    </View>
  )
}

const styles = StyleSheet.create({
  stickyDock: {
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 6,
  },
  dockRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  dockMeta: { flex: 1, gap: 2 },
  dockMint: { color: colors.text, fontFamily: fonts.display, fontSize: 14 },
  dockBps: { fontFamily: fonts.mono, fontSize: 12 },
  tradeBtn: {
    backgroundColor: colors.ctaBg,
    borderRadius: radii.pill,
    paddingHorizontal: 22,
    paddingVertical: 13,
    minHeight: 46,
    justifyContent: 'center',
  },
  tradeBtnRisk: { backgroundColor: colors.amber },
  tradeBtnText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 14 },
})
