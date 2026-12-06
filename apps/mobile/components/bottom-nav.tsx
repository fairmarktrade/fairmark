import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CoinGeckoBadge } from '@/components/coingecko-badge'
import { HomeNavIcon, MarketsNavIcon, SeekerNavIcon } from '@/components/icons'
import { colors, fonts } from '@/constants/theme'

export type HomeTab = 'home' | 'markets' | 'seeker'

const TABS: { id: HomeTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'markets', label: 'Markets' },
  { id: 'seeker', label: 'Seeker' },
]

export function BottomNav({
  activeTab,
  alertCount = 0,
  coingeckoMode,
  onSelect,
}: {
  activeTab: HomeTab
  alertCount?: number
  coingeckoMode?: string
  onSelect: (tab: HomeTab) => void
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.attributionBar}>
        <CoinGeckoBadge mode={coingeckoMode} compact />
      </View>
      <View style={styles.navRow}>
        {TABS.map((t) => {
          const active = activeTab === t.id
          const iconColor = active ? colors.text : colors.textMuted
          return (
            <Pressable
              key={t.id}
              onPress={() => onSelect(t.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.tabBtn, pressed && styles.pressed]}
            >
              <View style={styles.iconWrap}>
                {t.id === 'home' ? (
                  <HomeNavIcon size={20} color={iconColor} />
                ) : t.id === 'markets' ? (
                  <MarketsNavIcon size={20} color={iconColor} />
                ) : (
                  <SeekerNavIcon size={20} color={iconColor} />
                )}
                {t.id === 'home' && alertCount > 0 ? <View style={styles.alertDot} /> : null}
              </View>
              <Text style={[styles.label, active && styles.labelActive]}>{t.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  attributionBar: {
    paddingTop: 6,
    paddingBottom: 2,
    alignItems: 'center',
  },
  navRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  tabBtn: {
    flex: 1,
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  pressed: { opacity: 0.65 },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  alertDot: {
    position: 'absolute',
    top: -1,
    right: -5,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.emerald,
  },
  label: { color: colors.textMuted, fontFamily: fonts.sansMed, fontSize: 11, textAlign: 'center', width: '100%' },
  labelActive: { color: colors.text, fontFamily: fonts.sansSemi },
})
