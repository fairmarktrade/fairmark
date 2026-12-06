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
              <Sparkline points={props.sparkline} width={134} height={48} />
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
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.lg,
    padding: 18,
    gap: 14,
  },
  heroHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  assetTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  heroKicker: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 10, letterSpacing: 0.9 },
  assetName: { color: colors.textSecondary, fontFamily: fonts.sansMed, fontSize: 13 },
  sessionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.emeraldBg,
  },
  sessionChipGap: { backgroundColor: colors.amberBg },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  sessionText: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.3 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  priceLeft: { gap: 3 },
  heroPrice: { color: colors.text, fontFamily: fonts.display, fontSize: 38, letterSpacing: -1.2 },
  deltaText: { fontFamily: fonts.mono, fontSize: 12 },
  sparkWrap: { width: 134, alignItems: 'flex-end', gap: 3 },
  sparkLabel: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 9, letterSpacing: 0.6 },
  kpiStrip: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    paddingVertical: 11,
    gap: 8,
  },
  kpiCell: { flex: 1, gap: 3 },
  kpiKey: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 9, letterSpacing: 0.6 },
  kpiVal: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 12 },
  collisionBar: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.amberBorder,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  collisionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  collisionTitle: { color: colors.amber, fontFamily: fonts.monoBold, fontSize: 10, flex: 1, letterSpacing: 0.3 },
  collisionToggle: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 11 },
  collisionDetail: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },
})
