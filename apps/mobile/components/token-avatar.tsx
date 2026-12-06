import React, { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '@/constants/theme'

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
  const cleanSym = (symbol || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || '?'
  const accent = ACCENT_RING[cleanSym] ?? colors.emerald

  return (
    <View
      style={[
        styles.wrap,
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
      {uri && !failed ? (
        <Image
          source={{ uri }}
          onError={() => setFailed(true)}
          style={[styles.img, { width: size, height: size, borderRadius: size / 2 }]}
          accessibilityLabel={`${cleanSym} logo`}
        />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  monogram: {
    fontFamily: fonts.display,
    letterSpacing: -0.3,
  },
  img: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
})
