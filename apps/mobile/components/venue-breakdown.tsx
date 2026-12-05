import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, monoNum } from '@/constants/theme'
import { formatBps, formatUsd, type NormalizedVenue } from '@/lib/api'

export function VenueBreakdown({
  healthyVenueCount,
  trapVenueCount,
  venues,
  trapVenues,
  methodologyNote,
}: {
  healthyVenueCount: number
  trapVenueCount: number
  venues: NormalizedVenue[]
  trapVenues: NormalizedVenue[]
  methodologyNote: string
}) {
  return (
    <>
      {trapVenues.length > 0 ? (
        <View style={styles.trapCard}>
          <Text style={styles.trapTitle}>{trapVenueCount} FAKE-LIQUIDITY / DEAD-OI TRAPS EXCLUDED</Text>
          <Text style={styles.muted}>
            High reported volume atop tiny open interest — excluded from FairMark consensus:
          </Text>
          {trapVenues.slice(0, 4).map((tv) => (
            <View key={`${tv.exchangeId}-${tv.symbol}`} style={styles.trapRow}>
              <Text style={styles.trapMarket}>{tv.market}</Text>
              <Text style={[styles.trapMeta, monoNum]}>
                {formatUsd(tv.price, 2)} · {tv.trapReason}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Global Reference Venues ({healthyVenueCount} active)</Text>
        <View style={styles.card}>
          {venues.slice(0, 10).map((v) => (
            <View key={`${v.exchangeId}-${v.symbol}`} style={styles.venueRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.venueMarket}>{v.market}</Text>
                <Text style={styles.venueSub}>
                  OI {formatUsd(v.openInterestUsd, 0)} · Basis{' '}
                  {v.recomputedBasisBps !== null ? formatBps(v.recomputedBasisBps) : '—'}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.venuePrice, monoNum]}>{formatUsd(v.price, 2)}</Text>
                <Text style={[styles.venueDev, monoNum]}>{formatBps(v.deviationBps)}</Text>
              </View>
            </View>
          ))}
          <Text style={styles.methodology}>{methodologyNote}</Text>
        </View>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: '800', letterSpacing: 0.2 },
  muted: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  trapCard: {
    backgroundColor: colors.crimsonBg,
    borderWidth: 1,
    borderColor: colors.crimsonBorder,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  trapTitle: { color: colors.crimson, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  trapRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingTop: 4 },
  trapMarket: { color: colors.text, fontSize: 12, fontWeight: '700', flex: 1 },
  trapMeta: { color: colors.crimson, fontSize: 11, fontWeight: '700' },
  venueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  venueMarket: { color: colors.text, fontSize: 13, fontWeight: '700' },
  venueSub: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  venuePrice: { color: colors.text, fontSize: 13, fontWeight: '800' },
  venueDev: { color: colors.textSecondary, fontSize: 11, marginTop: 2 },
  methodology: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 6 },
})
