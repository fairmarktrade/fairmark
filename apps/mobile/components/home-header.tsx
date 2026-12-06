import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CloseIcon, FairMarkMark, SearchIcon, WalletIcon } from '@/components/icons'
import { LivePulseDot, SessionCountdown } from '@/components/live-primitives'
import { colors, fonts } from '@/constants/theme'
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
      <View style={styles.leftRow}>
        <FairMarkMark size={20} color={colors.text} accent={colors.emerald} />
        <Text style={styles.brand}>FAIRMARK</Text>
        {session ? (
          <View style={styles.sessionInline}>
            <LivePulseDot color={isGap ? colors.amber : colors.emerald} size={5} />
            <Text style={styles.sessionLabel} numberOfLines={1}>
              {session.label}
            </Text>
            <Text style={styles.sessionSep}>·</Text>
            <SessionCountdown session={session} compact />
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        {showSearchToggle ? (
          <Pressable
            onPress={onToggleSearch}
            accessibilityRole="button"
            accessibilityLabel="Toggle asset search"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            {searchActive ? <CloseIcon size={18} color={colors.text} /> : <SearchIcon size={19} color={colors.text} />}
          </Pressable>
        ) : null}

        <Pressable
          onPress={onPressWallet}
          accessibilityRole="button"
          accessibilityLabel={`Open Seeker wallet (${walletLabel})`}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <WalletIcon size={19} color={colors.text} />
          {walletConnected ? <View style={styles.connectedDot} /> : null}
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
    backgroundColor: colors.bg,
    gap: 6,
  },
  leftRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  brand: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 16,
    letterSpacing: 1.1,
    paddingRight: 2,
  },
  sessionInline: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  sessionLabel: {
    color: colors.textSecondary,
    fontFamily: fonts.sansMed,
    fontSize: 10,
    flexShrink: 1,
  },
  sessionSep: { color: colors.textMuted, fontSize: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.65 },
  connectedDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.emerald,
  },
})
