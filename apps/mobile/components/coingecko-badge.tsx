import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '@/constants/theme'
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
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.emerald,
  },
  attributionText: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  modeTag: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontSize: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    paddingHorizontal: 5,
    paddingVertical: 1,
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
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 0.9,
    flex: 1,
  },
  etTime: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontSize: 11,
  },
  sessionDetail: {
    color: colors.textSecondary,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
})
