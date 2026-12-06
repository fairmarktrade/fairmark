import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Sparkline } from '@/components/sparkline'
import { SpreadRuler } from '@/components/spread-ruler'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatUsd, type MarketSessionStatus, type RankedSolanaMint } from '@/lib/api'

interface RwaHeroCardProps {
  symbol: string
  name: string
  image?: string | null
  session: MarketSessionStatus
  consensusMarkUsd: number
  dispersionPct: number
  healthyVenueCount: number
  minHealthyVenueUsd: number | null
  maxHealthyVenueUsd: number | null
  change24hPct?: number | null
  volume24hUsd?: number | null
  marketCapUsd?: number | null
  sparkline?: { ts: number; price: number }[]
  solanaMints: RankedSolanaMint[]
  symbolCollisions: { symbol: string; count: number; issuers: string[] }[]
  onHaptic?: () => void
}

export function RwaHeroCard(props: RwaHeroCardProps) {
  const {
    symbol,
    name,
    image,
    session,
    consensusMarkUsd,
    dispersionPct,
    healthyVenueCount,
    minHealthyVenueUsd,
    maxHealthyVenueUsd,
    solanaMints,
    symbolCollisions,
    onHaptic,
  } = props
  const [collisionExpanded, setCollisionExpanded] = useState(false)
  const isGap = session.phase === 'WEEKEND_GAP' || session.phase === 'DAILY_PAUSE'
  const chg = props.change24hPct
  const chgUp = (chg ?? 0) >= 0

  return (
    <>
      <View style={styles.heroCard}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.assetTitle}>
            <TokenAvatar uri={image} symbol={symbol} size={36} />
            <View style={styles.flex}>
              <Text style={styles.heroKicker}>GLOBAL CONSENSUS MARK</Text>
              <Text style={styles.assetName} numberOfLines={1}>
                {name}
              </Text>
            </View>
          </View>
          <View style={[styles.sessionChip, isGap && styles.sessionChipGap]}>
            <View style={[styles.dot, { backgroundColor: isGap ? colors.amber : colors.emerald }]} />
            <Text style={[styles.sessionText, { color: isGap ? colors.amber : colors.emerald }]}>
              {session.label.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.priceRow}>
          <View style={styles.priceLeft}>
            <Text style={[styles.heroPrice, monoNum]}>{formatUsd(consensusMarkUsd, 2)}</Text>
            {chg !== null && chg !== undefined ? (
              <Text style={[styles.deltaText, monoNum, { color: chgUp ? colors.emerald : colors.crimson }]}>
                {chgUp ? '↗ +' : '↘ '}
                {chg.toFixed(2)}% (24h)
              </Text>
            ) : null}
          </View>
          {props.sparkline && props.sparkline.length >= 2 ? (
            <View style={styles.sparkWrap}>
              <Sparkline points={props.sparkline} height={48} />
              <Text style={styles.sparkLabel}>7D TREND</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.kpiStrip}>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiKey}>VENUES</Text>
            <Text style={[styles.kpiVal, monoNum]}>{healthyVenueCount}</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiKey}>SPREAD</Text>
            <Text style={[styles.kpiVal, monoNum, { color: colors.amber }]}>{dispersionPct.toFixed(2)}%</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiKey}>24H VOL</Text>
            <Text style={[styles.kpiVal, monoNum]}>{formatUsd(props.volume24hUsd, 0)}</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiKey}>MKT CAP</Text>
            <Text style={[styles.kpiVal, monoNum]}>{formatUsd(props.marketCapUsd, 0)}</Text>
          </View>
        </View>

        <SpreadRuler
          consensusMarkUsd={consensusMarkUsd}
          minVenueUsd={minHealthyVenueUsd}
          maxVenueUsd={maxHealthyVenueUsd}
          solanaMints={solanaMints}
        />
      </View>

      {symbolCollisions.length > 0 ? (
        <Pressable
          onPress={() => {
            onHaptic?.()
            setCollisionExpanded((p) => !p)
          }}
          style={styles.collisionBar}
        >
          <View style={styles.collisionHead}>
            <Text style={styles.collisionTitle}>
              SYMBOL COLLISION · {symbolCollisions[0].count} ISSUERS USE “{symbolCollisions[0].symbol}”
            </Text>
            <Text style={styles.collisionToggle}>{collisionExpanded ? 'Hide' : 'Details ▾'}</Text>
          </View>
          {collisionExpanded
            ? symbolCollisions.map((col) => (
                <Text key={col.symbol} style={styles.collisionDetail}>
                  Issuers: {col.issuers.join(', ')}. Verify exact SPL mint address below before swapping.
                </Text>
              ))
            : null}
        </Pressable>
      ) : null}
    </>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.lg,
    padding: 16,
    gap: 12,
  },
  heroHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  assetTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  heroKicker: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  assetName: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  sessionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.emeraldBg,
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  sessionChipGap: { backgroundColor: colors.amberBg },
  dot: { width: 6, height: 6, borderRadius: 3 },
  sessionText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  priceLeft: { gap: 3 },
  heroPrice: { color: colors.text, fontFamily: fonts.display, fontSize: 36, letterSpacing: -1.1 },
  deltaText: { fontFamily: fonts.mono, fontSize: 12 },
  sparkWrap: { width: 130, alignItems: 'flex-end', gap: 2 },
  sparkLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  kpiStrip: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.sm,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 6,
  },
  kpiCell: { flex: 1, gap: 2 },
  kpiKey: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  kpiVal: { color: colors.text, fontSize: 12, fontWeight: '800' },
  collisionBar: {
    backgroundColor: colors.amberBg,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: radii.md,
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 6,
  },
  collisionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  collisionTitle: { color: colors.amber, fontSize: 11, fontWeight: '900', flex: 1 },
  collisionToggle: { color: colors.text, fontSize: 11, fontWeight: '700' },
  collisionDetail: { color: colors.text, fontSize: 12, lineHeight: 17 },
})
