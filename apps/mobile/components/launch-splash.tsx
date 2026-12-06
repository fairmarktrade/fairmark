import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'
import { BlueprintGridBg, CoinGeckoEmblem, DualGlowCubesArt } from '@/components/splash-art'
import { colors, fonts } from '@/constants/theme'

const COINGECKO_GREEN = '#4BCC00'
const COINGECKO_API_PILL = '#A6EF5F'
const COINGECKO_INK = '#0D1217'
const DEFAULT_HOLD_MS = 1150
const DEFAULT_FADE_MS = 280

interface LaunchSplashProps {
  holdMs?: number
  fadeMs?: number
  onFinish?: () => void
}

export function LaunchSplash({ holdMs = DEFAULT_HOLD_MS, fadeMs = DEFAULT_FADE_MS, onFinish }: LaunchSplashProps) {
  const [visible, setVisible] = useState(true)
  const [dismissing, setDismissing] = useState(false)
  const [opacity] = useState(() => new Animated.Value(1))
  const [scale] = useState(() => new Animated.Value(0.95))
  const [sweep] = useState(() => new Animated.Value(0))
  const startedDismissRef = useRef(false)

  const triggerDismiss = useCallback(() => {
    if (startedDismissRef.current) return
    startedDismissRef.current = true
    setDismissing(true)
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: fadeMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1.04,
        duration: fadeMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false)
      onFinish?.()
    })
  }, [fadeMs, onFinish, opacity, scale])

  useEffect(() => {
    Animated.timing(scale, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()

    const sweepAnim = Animated.timing(sweep, {
      toValue: 1,
      duration: holdMs,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    })
    sweepAnim.start()

    const timer = setTimeout(triggerDismiss, holdMs)
    return () => {
      clearTimeout(timer)
      sweepAnim.stop()
    }
  }, [holdMs, scale, sweep, triggerDismiss])

  if (!visible) return null

  const sweepTranslateX = sweep.interpolate({
    inputRange: [0, 1],
    outputRange: [-40, 104],
  })

  return (
    <Animated.View
      testID="launch-splash"
      pointerEvents={dismissing ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.overlay, { opacity }]}
    >
      <BlueprintGridBg />
      <Pressable
        onPress={triggerDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss FairMark splash screen"
        style={styles.pressable}
      >
        <View style={styles.spacer} />

        <Animated.View style={[styles.centerBlock, { transform: [{ scale }] }]}>
          <DualGlowCubesArt width={212} height={186} />
          <Text style={styles.wordmark}>FairMark</Text>
        </Animated.View>

        <View style={styles.bottomLockup}>
          <View style={styles.cgRow}>
            <CoinGeckoEmblem size={22} />
            <Text style={styles.cgWordmark}>coingecko</Text>
            <View style={styles.apiPill}>
              <Text style={styles.apiPillText}>API</Text>
            </View>
          </View>
          <View style={styles.gaugeTrack}>
            <Animated.View style={[styles.gaugeSweep, { transform: [{ translateX: sweepTranslateX }] }]} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: colors.bg,
    zIndex: 999,
    elevation: 24,
  },
  pressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 64,
    paddingBottom: 56,
    paddingHorizontal: 24,
  },
  spacer: {
    height: 24,
  },
  centerBlock: {
    alignItems: 'center',
    gap: 14,
  },
  wordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 38,
    letterSpacing: -1.1,
  },
  bottomLockup: {
    alignItems: 'center',
    gap: 14,
  },
  cgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cgWordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 16,
    letterSpacing: -0.3,
  },
  apiPill: {
    backgroundColor: COINGECKO_API_PILL,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  apiPillText: {
    color: COINGECKO_INK,
    fontFamily: fonts.monoBold,
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  gaugeTrack: {
    width: 104,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.surfaceInteractive,
    overflow: 'hidden',
  },
  gaugeSweep: {
    width: 40,
    height: 2,
    borderRadius: 1,
    backgroundColor: COINGECKO_GREEN,
  },
})
