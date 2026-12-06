import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { LivePulseDot } from '@/components/live-primitives'
import { colors, radii } from '@/constants/theme'
import type { MarketSessionStatus } from '@/lib/api'

export function HomeHeader({
  session,
  showSearchToggle,
  searchActive,
  walletConnected,
  walletLabel,
  onToggleSearch,
  onPressWallet,
}: {
  session?: MarketSessionStatus
  showSearchToggle: boolean
  searchActive: boolean
  walletConnected: boolean
  walletLabel: string
  onToggleSearch: () => void
  onPressWallet: () => void
}) {
  const isGap = session?.phase === 'WEEKEND_GAP' || session?.phase === 'DAILY_PAUSE'

  return (
    <View style={styles.header}>
      <View style={styles.brandCol}>
        <Text style={styles.brand}>FAIRMARK</Text>
        {session ? (
          <View style={styles.sessionPill}>
            <LivePulseDot color={isGap ? colors.amber : colors.emerald} size={6} />
            <Text style={[styles.sessionText, { color: isGap ? colors.amber : colors.emerald }]} numberOfLines={1}>
              {session.label.toUpperCase()} · {session.etTimeLabel}
            </Text>
          </View>
        ) : (
          <Text style={styles.tagline}>Solana RWA execution terminal</Text>
        )}
      </View>

      <View style={styles.headerActions}>
        {showSearchToggle ? (
          <Pressable
            onPress={onToggleSearch}
            accessibilityRole="button"
            accessibilityLabel="Toggle asset search"
            style={[styles.iconBtn, searchActive && styles.iconBtnActive]}
          >
            <Text style={styles.iconBtnText}>{searchActive ? '✕' : '⌕'}</Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={onPressWallet}
          accessibilityRole="button"
          accessibilityLabel="Open Seeker wallet"
          style={styles.walletChip}
        >
          <View style={[styles.dot, { backgroundColor: walletConnected ? colors.emerald : colors.amber }]} />
          <Text style={styles.walletChipText}>{walletLabel}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  brandCol: { gap: 3, flexShrink: 1 },
  brand: { color: colors.text, fontSize: 19, fontWeight: '900', letterSpacing: 1.4 },
  tagline: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  sessionPill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sessionText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: { backgroundColor: colors.surfaceElevated, borderColor: colors.emeraldBorder },
  iconBtnText: { color: colors.text, fontSize: 17, fontWeight: '700' },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: radii.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  walletChipText: { color: colors.text, fontSize: 12, fontWeight: '700' },
})
