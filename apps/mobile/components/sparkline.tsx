import { Image } from 'expo-image'
import { Base64 } from 'js-base64'
import React, { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { colors } from '@/constants/theme'

function buildSmoothCurveSvg(
  points: { ts: number; price: number }[],
  width: number,
  height: number,
  strokeColor: string,
): string {
  const prices = points.map((p) => p.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const span = max - min || 1
  const padX = 4
  const padRight = 13
  const padTop = 10
  const padBottom = 10
  const plotW = width - padX - padRight
  const plotH = height - padTop - padBottom

  const coords = prices.map((val, idx) => {
    const x = padX + (idx / Math.max(1, prices.length - 1)) * plotW
    const y = padTop + (1 - (val - min) / span) * plotH
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) }
  })

  // Smooth quadratic Bezier midpoint path (institutional continuous financial curve)
  let linePath = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 1; i < coords.length - 1; i++) {
    const midX = ((coords[i].x + coords[i + 1].x) / 2).toFixed(1)
    const midY = ((coords[i].y + coords[i + 1].y) / 2).toFixed(1)
    linePath += ` Q ${coords[i].x} ${coords[i].y} ${midX} ${midY}`
  }
  const last = coords[coords.length - 1]
  linePath += ` T ${last.x} ${last.y}`

  const areaPath = `${linePath} L ${last.x} ${height} L ${coords[0].x} ${height} Z`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.30"/>
        <stop offset="78%" stop-color="${strokeColor}" stop-opacity="0.04"/>
        <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${areaPath}" fill="url(#g)"/>
    <path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last.x}" cy="${last.y}" r="9.5" fill="${strokeColor}" fill-opacity="0.26"/>
    <circle cx="${last.x}" cy="${last.y}" r="4.0" fill="${strokeColor}"/>
  </svg>`
}

export function Sparkline({
  points,
  width = 320,
  height = 56,
  accentColor,
}: {
  points: { ts: number; price: number }[]
  width?: number
  height?: number
  accentColor?: string
}) {
  const uri = useMemo(() => {
    if (!points || points.length < 2) return null
    const positive = points[points.length - 1].price >= points[0].price
    const stroke = accentColor ?? (positive ? colors.emerald : colors.crimson)
    const svg = buildSmoothCurveSvg(points, Math.max(80, width), Math.max(44, height), stroke)
    return `data:image/svg+xml;base64,${Base64.encode(svg)}`
  }, [points, width, height, accentColor])

  if (!uri) return null

  return (
    <View style={[styles.container, { height }]}>
      <Image source={{ uri }} style={styles.img} contentFit="fill" />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
  img: {
    width: '100%',
    height: '100%',
  },
})
