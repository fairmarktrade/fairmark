import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SpreadRuler } from '@/components/spread-ruler'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, monoNum, radii } from '@/constants/theme'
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

  return (
    <>
      <View style={styles.heroCard}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.assetTitle}>
            <TokenAvatar uri={image} symbol={symbol} size={34} />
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
          <Text style={[styles.heroPrice, monoNum]}>{formatUsd(consensusMarkUsd, 2)}</Text>
          <View style={styles.spreadChip}>
            <Text style={[styles.spreadVal, monoNum]}>{dispersionPct.toFixed(2)}% SPREAD</Text>
            <Text style={styles.spreadSub}>{healthyVenueCount} venues</Text>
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
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  heroPrice: { color: colors.text, fontSize: 34, fontWeight: '900', letterSpacing: -1 },
  spreadChip: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'flex-end',
  },
  spreadVal: { color: colors.amber, fontSize: 12, fontWeight: '900' },
  spreadSub: { color: colors.textMuted, fontSize: 10, fontWeight: '600' },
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
