import React, { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, type StyleProp, type TextStyle, View } from 'react-native'
import { colors, monoNum } from '@/constants/theme'
import { formatCountdown, type MarketSessionStatus } from '@/lib/api'

export function LivePulseDot({ color = colors.emerald, size = 7 }: { color?: string; size?: number }) {
  const [pulse] = useState(() => new Animated.Value(0))

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(400),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])

  const ringSize = size * 2.4
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.35] })
  const ringOpacity = pulse.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.55, 0.35, 0] })

  return (
    <View style={[styles.dotWrap, { width: ringSize, height: ringSize }]}>
      <Animated.View
        style={[
          styles.halo,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            backgroundColor: color,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  )
}

export function FlashValue({
  numericValue,
  formatted,
  style,
}: {
  numericValue: number | null | undefined
  formatted: string
  style?: StyleProp<TextStyle>
}) {
  const prevRef = useRef<number | null | undefined>(undefined)
  const [flashTone, setFlashTone] = useState<'up' | 'down' | null>(null)

  useEffect(() => {
    const prev = prevRef.current
    prevRef.current = numericValue
    if (prev === undefined || prev === null || numericValue === undefined || numericValue === null) return
    if (Math.abs(numericValue - prev) < 1e-9) return
    setFlashTone(numericValue > prev ? 'up' : 'down')
    const timer = setTimeout(() => setFlashTone(null), 700)
    return () => clearTimeout(timer)
  }, [numericValue])

  const flashColor = flashTone === 'up' ? colors.emerald : flashTone === 'down' ? colors.crimson : undefined

  return <Text style={[style, monoNum, flashColor ? { color: flashColor } : null]}>{formatted}</Text>
}

export function SessionCountdown({ session, compact = false }: { session?: MarketSessionStatus; compact?: boolean }) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    if (!session?.nextTransitionIso) return
    const id = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [session?.nextTransitionIso])

  const clock = formatCountdown(session?.nextTransitionIso, nowMs)
  if (!session || !clock) return null

  const label = (session.nextTransitionLabel ?? 'Next session').toUpperCase()
  return (
    <Text style={[compact ? styles.compactClock : styles.clock, monoNum]}>
      {compact ? `${label} ${clock}` : `${label} IN ${clock}`}
    </Text>
  )
}

export function SyncFreshness({ updatedAt }: { updatedAt: number }) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    if (!updatedAt) return
    const id = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [updatedAt])

  if (!updatedAt) return null
  const ageSec = Math.max(0, Math.floor((nowMs - updatedAt) / 1000))
  const label = ageSec < 3 ? 'LIVE' : ageSec < 60 ? `${ageSec}s ago` : `${Math.floor(ageSec / 60)}m ago`
  return <Text style={[styles.syncText, monoNum]}>{label}</Text>
}

const styles = StyleSheet.create({
  dotWrap: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  clock: { color: colors.text, fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  compactClock: { color: colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 0.2 },
  syncText: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
})
