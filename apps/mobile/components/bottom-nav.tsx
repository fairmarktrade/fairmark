import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CoinGeckoBadge } from '@/components/coingecko-badge'
import { colors, radii } from '@/constants/theme'

export type HomeTab = 'markets' | 'watchlist' | 'seeker'

const TABS: { id: HomeTab; label: string; glyph: string }[] = [
  { id: 'markets', label: 'Markets', glyph: '◈' },
  { id: 'watchlist', label: 'Watchlist', glyph: '◎' },
  { id: 'seeker', label: 'Seeker', glyph: '❖' },
]

export function BottomNav({
  activeTab,
  watchlistCount,
  coingeckoMode,
  onSelect,
}: {
  activeTab: HomeTab
  watchlistCount: number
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
          return (
            <Pressable
              key={t.id}
              onPress={() => onSelect(t.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.tabBtn, pressed && styles.pressed]}
            >
              <View style={[styles.pill, active && styles.pillActive]}>
                <Text style={[styles.glyph, active && styles.glyphActive]}>{t.glyph}</Text>
                <Text style={[styles.label, active && styles.labelActive]}>
                  {t.id === 'watchlist' && watchlistCount > 0 ? `${t.label} (${watchlistCount})` : t.label}
                </Text>
              </View>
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
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  attributionBar: {
    paddingTop: 6,
    paddingBottom: 2,
    alignItems: 'center',
  },
  navRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: { opacity: 0.75 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    overflow: 'hidden',
  },
  pillActive: {
    backgroundColor: colors.surfaceElevated,
  },
  glyph: { color: colors.textMuted, fontSize: 13 },
  glyphActive: { color: colors.emerald },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  labelActive: { color: colors.text, fontWeight: '800' },
})
