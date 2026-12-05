import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors } from '@/constants/theme'
import type { MarketSessionStatus } from '@/lib/api'

export function CoinGeckoBadge({ mode, compact = false }: { mode?: string; compact?: boolean }) {
  const modeLabel = mode === 'analyst_pro' ? 'ANALYST PRO' : mode === 'demo_key' ? 'DEMO KEY' : 'PUBLIC FEED'
  return (
    <View style={[styles.attributionRow, compact && styles.attributionCompact]}>
      <View style={styles.dot} />
      <Text style={styles.attributionText} numberOfLines={1}>
        {compact ? 'Data by Coingecko API · Labels by FairMark' : 'Data by Coingecko API · Scores & labels by FairMark'}
      </Text>
      {mode ? <Text style={styles.modeTag}>{modeLabel}</Text> : null}
    </View>
  )
}

export function SessionBanner({ session }: { session?: MarketSessionStatus }) {
  if (!session) return null
  const isGap = session.phase === 'WEEKEND_GAP' || session.phase === 'DAILY_PAUSE'
  const accent = isGap ? colors.amber : colors.emerald
  const bg = isGap ? colors.amberBg : colors.emeraldBg
  const border = isGap ? colors.amberBorder : colors.emeraldBorder

  return (
    <View style={[styles.sessionBox, { backgroundColor: bg, borderColor: border }]}>
      <View style={styles.sessionTop}>
        <View style={[styles.pulseDot, { backgroundColor: accent }]} />
        <Text style={[styles.sessionLabel, { color: accent }]}>{session.label.toUpperCase()}</Text>
        <Text style={styles.etTime}>{session.etTimeLabel}</Text>
      </View>
      <Text style={styles.sessionDetail}>{session.detail}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  attributionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  attributionCompact: {
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.emerald,
  },
  attributionText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  modeTag: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  sessionBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  sessionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  sessionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    flex: 1,
  },
  etTime: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  sessionDetail: {
    color: colors.textSecondary,
    fontSize: 12,
  },
})
