import React, { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { colors, radii } from '@/constants/theme'

function ShimmerBox({
  height,
  width,
  radius = radii.sm,
}: {
  height: number
  width?: number | `${number}%`
  radius?: number
}) {
  const opacity = useSharedValue(0.35)

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.75, { duration: 750 }), -1, true)
  }, [opacity])

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  return (
    <Animated.View
      style={[
        styles.bone,
        animStyle,
        {
          height,
          width: width ?? '100%',
          borderRadius: radius,
        },
      ]}
    />
  )
}

export function MarketsSkeleton() {
  return (
    <View style={styles.list}>
      <View style={styles.carouselRow}>
        <ShimmerBox height={116} width="58%" radius={radii.md} />
        <ShimmerBox height={116} width="38%" radius={radii.md} />
      </View>
      {[0, 1, 2, 3, 4].map((idx) => (
        <View key={idx} style={styles.rowCard}>
          <ShimmerBox height={38} width={38} radius={19} />
          <View style={styles.rowBody}>
            <ShimmerBox height={14} width="36%" radius={6} />
            <ShimmerBox height={11} width="64%" radius={5} />
          </View>
          <View style={styles.rowRight}>
            <ShimmerBox height={15} width={66} radius={6} />
            <ShimmerBox height={12} width={48} radius={5} />
          </View>
        </View>
      ))}
    </View>
  )
}

export function DetailSkeleton() {
  return (
    <View style={styles.list}>
      <ShimmerBox height={176} radius={radii.lg} />
      <ShimmerBox height={44} radius={radii.md} />
      <ShimmerBox height={96} radius={radii.md} />
      <ShimmerBox height={96} radius={radii.md} />
      <ShimmerBox height={96} radius={radii.md} />
    </View>
  )
}

const styles = StyleSheet.create({
  bone: { backgroundColor: colors.surfaceElevated },
  list: { paddingHorizontal: 16, paddingTop: 8, gap: 10 },
  carouselRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 14,
    gap: 12,
  },
  rowBody: { flex: 1, gap: 6 },
  rowRight: { alignItems: 'flex-end', gap: 6 },
})
