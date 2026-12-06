import React, { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, radii } from '@/constants/theme'

export interface ToastMessage {
  id: number
  text: string
  tone?: 'mint' | 'amber' | 'danger' | 'info'
}

export function ToastBanner({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onDismiss, 2400)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  const tone = toast.tone ?? 'mint'
  const dotColor =
    tone === 'danger'
      ? colors.crimson
      : tone === 'amber'
        ? colors.amber
        : tone === 'info'
          ? colors.cyan
          : colors.emerald

  return (
    <View pointerEvents="none" style={styles.wrap}>
      <View style={[styles.pill, { borderColor: `${dotColor}55` }]}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <Text style={styles.text} numberOfLines={2}>
          {toast.text}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 92,
    alignItems: 'center',
    zIndex: 50,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceInteractive,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '100%',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { color: colors.text, fontFamily: fonts.sansSemi, fontSize: 12 },
})
