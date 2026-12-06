import { Image } from 'expo-image'
import { Base64 } from 'js-base64'
import React from 'react'

function toSvgUri(svg: string): string {
  return `data:image/svg+xml;base64,${Base64.encode(svg)}`
}

function SvgIcon({ svg, size }: { svg: string; size: number }) {
  return <Image source={{ uri: toSvgUri(svg) }} style={{ width: size, height: size }} contentFit="contain" />
}

export function FairMarkMark({
  size = 20,
  color = '#FFFFFF',
  accent = '#D4FF00',
}: {
  size?: number
  color?: string
  accent?: string
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">
    <path d="M5 3h14l-2.2 4H9.4v3.4h7.2l-2 3.8H9.4V21H5V3z" fill="${color}"/>
    <circle cx="17.8" cy="17.8" r="2.6" fill="${accent}"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}

export function HomeNavIcon({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">
    <path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5a1 1 0 0 0-1-1h-3a1 1 0 0 0-1 1V21H5a1 1 0 0 1-1-1v-9.5z"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}

export function MarketsNavIcon({ size = 20, color = '#8E929B' }: { size?: number; color?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">
    <polyline points="3.5 17 9 11.5 13 15.5 20.5 7.5"/>
    <polyline points="15.5 7.5 20.5 7.5 20.5 12.5"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}

export function SeekerNavIcon({ size = 20, color = '#8E929B' }: { size?: number; color?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">
    <rect x="6.5" y="2.8" width="11" height="18.4" rx="2.4"/>
    <line x1="10.5" y1="17.8" x2="13.5" y2="17.8"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}

export function SearchIcon({ size = 19, color = '#FFFFFF' }: { size?: number; color?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">
    <circle cx="11" cy="11" r="6.8"/>
    <line x1="16.2" y1="16.2" x2="20.5" y2="20.5"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}

export function CloseIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" width="${size}" height="${size}">
    <line x1="6" y1="6" x2="18" y2="18"/>
    <line x1="18" y1="6" x2="6" y2="18"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}

export function WalletIcon({ size = 19, color = '#FFFFFF' }: { size?: number; color?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">
    <rect x="3.2" y="5.5" width="17.6" height="13" rx="2.5"/>
    <path d="M15.2 12h5.6"/>
    <circle cx="16.2" cy="12" r="1" fill="${color}" stroke="none"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}

export function ArrowRightIcon({ size = 16, color = '#000000' }: { size?: number; color?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">
    <line x1="4" y1="12" x2="19" y2="12"/>
    <polyline points="13.5 6.5 19.5 12 13.5 17.5"/>
  </svg>`
  return <SvgIcon svg={svg} size={size} />
}
