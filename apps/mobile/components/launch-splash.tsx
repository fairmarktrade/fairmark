import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'
import { FairMarkMark } from '@/components/icons'
import { BlueprintGridBg, CoinGeckoEmblem, DualGlowCubesArt } from '@/components/splash-art'
import { colors, fonts, radii } from '@/constants/theme'

const COINGECKO_GREEN = '#4BCC00'
const COINGECKO_API_PILL = '#A6EF5F'
const COINGECKO_INK = '#0D1217'
const DEFAULT_HOLD_MS = 1450
const DEFAULT_FADE_MS = 320

interface LaunchSplashProps {
  holdMs?: number
  fadeMs?: number
  onFinish?: () => void
}

export function LaunchSplash({ holdMs = DEFAULT_HOLD_MS, fadeMs = DEFAULT_FADE_MS, onFinish }: LaunchSplashProps) {
  const [visible, setVisible] = useState(true)
  const [dismissing, setDismissing] = useState(false)
  const [opacity] = useState(() => new Animated.Value(1))
  const [scale] = useState(() => new Animated.Value(0.96))
  const [pulse] = useState(() => new Animated.Value(1))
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
        toValue: 1.03,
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
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    )
    pulseLoop.start()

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
      pulseLoop.stop()
      sweepAnim.stop()
    }
  }, [holdMs, pulse, scale, sweep, triggerDismiss])

  if (!visible) return null

  const sweepTranslateX = sweep.interpolate({
    inputRange: [0, 1],
    outputRange: [-54, 148],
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
        <View style={styles.partnerRow}>
          <View style={styles.partnerItem}>
            <CoinGeckoEmblem size={20} />
            <Text style={styles.cgWordmark}>coingecko</Text>
            <View style={styles.apiPill}>
              <Text style={styles.apiPillText}>API</Text>
            </View>
          </View>
          <Text style={styles.partnerTimes}>×</Text>
          <View style={styles.partnerItem}>
            <FairMarkMark size={16} color={colors.text} accent={colors.emerald} />
            <Text style={styles.fmMini}>fairmark</Text>
          </View>
        </View>

        <Animated.View style={[styles.heroBlock, { transform: [{ scale }] }]}>
          <View style={styles.splitLockup}>
            <Text style={styles.heroTitle}>FairMark</Text>
            <View style={styles.splitBar} />
            <View>
              <Text style={styles.heroSubLine}>See the</Text>
              <Text style={styles.heroSubLine}>real price.</Text>
            </View>
          </View>

          <Text style={styles.heroCopy}>Tokenized stocks on Solana Seeker with real-time global venue consensus.</Text>

          <View style={styles.diagramRow}>
            <View style={styles.calloutColLeft}>
              <View style={styles.calloutPair}>
                <Text style={styles.calloutTextRight}>{'21K+ coins\nRWA + onchain'}</Text>
                <View style={styles.leaderLine} />
              </View>
              <View style={styles.calloutPair}>
                <Text style={styles.calloutTextRight}>{'70+ venues\nlive depth'}</Text>
                <View style={styles.leaderLine} />
              </View>
            </View>

            <DualGlowCubesArt width={156} height={140} />

            <View style={styles.calloutColRight}>
              <View style={styles.calloutPair}>
                <View style={styles.leaderLine} />
                <Text style={styles.calloutTextLeft}>{'Fake-OI traps\nauto-filtered'}</Text>
              </View>
              <View style={styles.calloutPair}>
                <View style={styles.leaderLine} />
                <Text style={styles.calloutTextLeft}>{'Solana Seeker\nSeed Vault'}</Text>
              </View>
            </View>
          </View>
        </Animated.View>

        <View style={styles.bottomLockup}>
          <View style={styles.livePill}>
            <Animated.View style={[styles.liveDot, { opacity: pulse }]} />
            <Text style={styles.livePillText}>Data by CoinGecko API · Analyst Pro</Text>
          </View>
          <View style={styles.gaugeTrack}>
            <Animated.View style={[styles.gaugeSweep, { transform: [{ translateX: sweepTranslateX }] }]} />
          </View>
          <Text style={styles.disclaimer}>Consensus marks, mint rankings &amp; risk labels by FairMark</Text>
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
    paddingBottom: 48,
    paddingHorizontal: 14,
  },
  partnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  partnerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cgWordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 15,
    letterSpacing: -0.3,
  },
  apiPill: {
    backgroundColor: COINGECKO_API_PILL,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  apiPillText: {
    color: COINGECKO_INK,
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  partnerTimes: {
    color: colors.textMuted,
    fontFamily: fonts.sansMed,
    fontSize: 14,
  },
  fmMini: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  heroBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  splitLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 38,
    letterSpacing: -1.1,
  },
  splitBar: {
    width: 2.5,
    height: 40,
    backgroundColor: COINGECKO_GREEN,
    borderRadius: 2,
  },
  heroSubLine: {
    color: colors.text,
    fontFamily: fonts.displayMed,
    fontSize: 17,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  heroCopy: {
    color: colors.textSecondary,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 280,
  },
  diagramRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  calloutColLeft: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 110,
  },
  calloutColRight: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    height: 110,
  },
  calloutPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calloutTextRight: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontSize: 9.5,
    lineHeight: 13,
    textAlign: 'right',
  },
  calloutTextLeft: {
    color: colors.textSecondary,
    fontFamily: fonts.mono,
    fontSize: 9.5,
    lineHeight: 13,
    textAlign: 'left',
  },
  leaderLine: {
    width: 14,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairlineStrong,
  },
  bottomLockup: {
    alignItems: 'center',
    gap: 12,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(75, 204, 0, 0.11)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(75, 204, 0, 0.36)',
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COINGECKO_GREEN,
  },
  livePillText: {
    color: colors.text,
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  gaugeTrack: {
    width: 148,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.surfaceInteractive,
    overflow: 'hidden',
  },
  gaugeSweep: {
    width: 54,
    height: 2,
    borderRadius: 1,
    backgroundColor: COINGECKO_GREEN,
  },
  disclaimer: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    fontSize: 10.5,
    textAlign: 'center',
  },
})
