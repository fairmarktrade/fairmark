import React, { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { colors } from '@/constants/theme'

const ACCENT_RING: Record<string, string> = {
  NVDA: '#76B900',
  TSLA: '#E31937',
  XAU: '#F5B041',
  GOLD: '#F5B041',
  SPY: '#38BDF8',
  AAPL: '#A3B1C6',
  CRCL: '#00E599',
  SPCX: '#60A5FA',
}

export function TokenAvatar({ uri, symbol, size = 38 }: { uri?: string | null; symbol: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  const cleanSym = (symbol || '?').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const accent = ACCENT_RING[cleanSym] ?? colors.emerald

  if (uri && !failed) {
    return (
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      >
        <Image
          source={{ uri }}
          onError={() => setFailed(true)}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          accessibilityLabel={`${cleanSym} logo`}
        />
      </View>
    )
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: `${accent}55`,
          backgroundColor: `${accent}18`,
        },
      ]}
    >
      <Text style={[styles.monogram, { fontSize: Math.max(11, Math.round(size * 0.32)), color: accent }]}>
        {cleanSym.slice(0, 3)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  monogram: {
    fontWeight: '900',
    letterSpacing: -0.3,
  },
})
