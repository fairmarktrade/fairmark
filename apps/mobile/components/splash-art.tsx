import { Image } from 'expo-image'
import { Base64 } from 'js-base64'
import React from 'react'
import { StyleSheet, View } from 'react-native'

function toSvgUri(svg: string): string {
  return `data:image/svg+xml;base64,${Base64.encode(svg)}`
}

/**
 * Subtle dark blueprint data-grid echoing Superteam x CoinGecko Long Tail hero geometry
 */
export function BlueprintGridBg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 840" width="400" height="840" preserveAspectRatio="xMidYMid slice">
    <defs>
      <pattern id="g" width="50" height="50" patternUnits="userSpaceOnUse">
        <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#FFFFFF" stroke-opacity="0.055" stroke-width="1"/>
      </pattern>
      <radialGradient id="glowL" cx="34%" cy="50%" r="36%">
        <stop offset="0%" stop-color="#4BCC00" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glowR" cx="68%" cy="52%" r="36%">
        <stop offset="0%" stop-color="#A855F7" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="fadeV" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.88"/>
        <stop offset="22%" stop-color="#000000" stop-opacity="0.12"/>
        <stop offset="76%" stop-color="#000000" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.94"/>
      </linearGradient>
    </defs>
    <rect width="400" height="840" fill="#000000"/>
    <rect width="400" height="840" fill="url(#g)"/>
    <rect width="400" height="840" fill="url(#glowL)"/>
    <rect width="400" height="840" fill="url(#glowR)"/>
    <rect width="400" height="840" fill="url(#fadeV)"/>
  </svg>`

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={{ uri: toSvgUri(svg) }} style={StyleSheet.absoluteFill} contentFit="cover" />
    </View>
  )
}

/**
 * Circular CoinGecko gecko emblem (#FFE866 disc + #4BCC00/#35AF00 gecko silhouette)
 */
export function CoinGeckoEmblem({ size = 22 }: { size?: number }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
    <circle cx="32" cy="32" r="30" fill="#FFE866"/>
    <path d="M16 54c1-13 5-25 13-32 7-6 18-5 22 1 3 5 1 11-5 14-5 2-10 2-13 5-2 3-3 8-4 13z" fill="#4BCC00"/>
    <path d="M29 22c-6 4-10 13-11 26l4 2c2-11 6-18 11-22 3-2 7-3 10-3-4-4-10-5-14-3z" fill="#35AF00"/>
    <circle cx="37" cy="27" r="4.2" fill="#FFFFFF"/>
    <circle cx="38.2" cy="26.6" r="2.1" fill="#0D1217"/>
    <path d="M40 35c4 0 8-2 10-4" fill="none" stroke="#19412D" stroke-width="2" stroke-linecap="round"/>
  </svg>`

  return <Image source={{ uri: toSvgUri(svg) }} style={{ width: size, height: size }} contentFit="contain" />
}

/**
 * Dual glowing tilted 3D cubes inspired by the Long Tail hero:
 * Left = CoinGecko lime cube (#4BCC00/#A6EF5F + #FFE866 emblem)
 * Right = Solana / FairMark electric violet-obsidian cube (F-mark + #D4FF00 precision dot)
 */
export function DualGlowCubesArt({ width = 166, height = 148 }: { width?: number; height?: number }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220" width="${width}" height="${height}">
    <defs>
      <radialGradient id="floorL" cx="38%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#4BCC00" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#4BCC00" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="floorR" cx="62%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#C026D3" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#7C3AED" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="cgTop" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E4FF7A"/>
        <stop offset="100%" stop-color="#7EE823"/>
      </linearGradient>
      <linearGradient id="cgFront" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#8DF02F"/>
        <stop offset="60%" stop-color="#4BCC00"/>
        <stop offset="100%" stop-color="#298700"/>
      </linearGradient>
      <linearGradient id="cgSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#35AF00"/>
        <stop offset="100%" stop-color="#154D00"/>
      </linearGradient>
      <linearGradient id="fmTop" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#DDD6FE"/>
        <stop offset="45%" stop-color="#A855F7"/>
        <stop offset="100%" stop-color="#6D28D9"/>
      </linearGradient>
      <linearGradient id="fmFront" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#9333EA"/>
        <stop offset="55%" stop-color="#6D28D9"/>
        <stop offset="100%" stop-color="#2E1065"/>
      </linearGradient>
      <linearGradient id="fmSide" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E879F9"/>
        <stop offset="100%" stop-color="#7E22CE"/>
      </linearGradient>
    </defs>

    <!-- Ambient floor glow -->
    <ellipse cx="94" cy="194" rx="58" ry="14" fill="url(#floorL)"/>
    <ellipse cx="166" cy="194" rx="58" ry="14" fill="url(#floorR)"/>

    <!-- Left Cube: CoinGecko Glowing Lime Cube (flush 3D extrusion) -->
    <g transform="translate(80 112) rotate(-10)">
      <path d="M-36,-33 L-19,-49 Q-14,-53 -7,-53 L46,-53 Q56,-53 56,-43 L56,23 Q56,30 51,35 L35,45 Z" fill="url(#cgSide)"/>
      <path d="M-36,-33 L-19,-49 Q-14,-53 -7,-53 L46,-53 Q54,-53 55,-45 L38,-33 Z" fill="url(#cgTop)"/>
      <rect x="-42" y="-36" width="82" height="82" rx="15" fill="url(#cgFront)" stroke="#E4FF80" stroke-opacity="0.72" stroke-width="1.5"/>
      <circle cx="-1" cy="5" r="27" fill="#FFE866"/>
      <path d="M-15 24c1-11 4-21 11-27 6-5 15-4 18 1 2 4 1 9-4 12-4 2-8 2-11 4-2 3-3 7-3 11z" fill="#4BCC00"/>
      <path d="M-4 -3c-5 3-8 11-9 22l3 2c2-9 5-15 9-19 2-2 6-3 9-3-3-3-8-4-12-2z" fill="#35AF00"/>
      <circle cx="4" cy="1" r="3.6" fill="#FFFFFF"/>
      <circle cx="5" cy="0.8" r="1.8" fill="#0D1217"/>
    </g>

    <!-- Right Cube: Solana / FairMark Electric Violet-Monolith Cube (flush 3D extrusion) -->
    <g transform="translate(178 116) rotate(11)">
      <path d="M36,-33 L19,-49 Q14,-53 7,-53 L-46,-53 Q-56,-53 -56,-43 L-56,23 Q-56,30 -51,35 L-35,45 Z" fill="url(#fmSide)"/>
      <path d="M36,-33 L19,-49 Q14,-53 7,-53 L-46,-53 Q-54,-53 -55,-45 L-38,-33 Z" fill="url(#fmTop)"/>
      <rect x="-40" y="-36" width="82" height="82" rx="15" fill="url(#fmFront)" stroke="#E879F9" stroke-opacity="0.68" stroke-width="1.5"/>
      <!-- FairMark F-Mark + Acid Lime Precision Dot -->
      <path d="M-18 -15h38l-6 11H-5.5v9.5h19.5l-5.5 10.5H-5.5v17.5H-18V-15z" fill="#FFFFFF"/>
      <circle cx="16.5" cy="25" r="7.2" fill="#D4FF00"/>
    </g>
  </svg>`

  return <Image source={{ uri: toSvgUri(svg) }} style={{ width, height }} contentFit="contain" />
}
