import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts, monoNum } from '@/constants/theme'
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
  const [view, setView] = useState<'venues' | 'traps'>(trapVenues.length > 0 ? 'traps' : 'venues')

  return (
    <View style={styles.section}>
      <View style={styles.segmentWrap}>
        <Pressable onPress={() => setView('venues')} style={[styles.segBtn, view === 'venues' && styles.segBtnActive]}>
          <Text style={[styles.segText, view === 'venues' && styles.segTextActive]}>
            Active Venues ({healthyVenueCount})
          </Text>
        </Pressable>
        <Pressable onPress={() => setView('traps')} style={[styles.segBtn, view === 'traps' && styles.segBtnTrap]}>
          <Text style={[styles.segText, view === 'traps' && styles.segTextTrap]}>
            Traps Excluded ({trapVenueCount})
          </Text>
        </Pressable>
      </View>

      {view === 'traps' ? (
        <View style={[styles.card, trapVenues.length > 0 && styles.trapCard]}>
          {trapVenues.length === 0 ? (
            <Text style={styles.muted}>No fake open-interest or stale derivative venues detected right now.</Text>
          ) : (
            <>
              <Text style={styles.trapLead}>
                High reported 24h volume atop tiny open interest — automatically excluded from FairMark consensus:
              </Text>
              {trapVenues.slice(0, 6).map((tv) => (
                <View key={`${tv.exchangeId}-${tv.symbol}`} style={styles.venueRow}>
                  <View style={styles.flex}>
                    <Text style={styles.venueMarket}>{tv.market}</Text>
                    <Text style={[styles.trapReason, monoNum]}>{tv.trapReason}</Text>
                  </View>
                  <Text style={[styles.trapPrice, monoNum]}>{formatUsd(tv.price, 2)}</Text>
                </View>
              ))}
            </>
          )}
          <Text style={styles.methodology}>
            Trap flags and consensus marks are computed by FairMark from Coingecko API market data.
          </Text>
        </View>
      ) : (
        <View style={styles.card}>
          {venues.length === 0 ? (
            <Text style={styles.muted}>No active global perpetual reference venues indexed for this asset.</Text>
          ) : (
            venues.slice(0, 8).map((v) => (
              <View key={`${v.exchangeId}-${v.symbol}`} style={styles.venueRow}>
                <View style={styles.flex}>
                  <Text style={styles.venueMarket}>{v.market}</Text>
                  <Text style={[styles.venueSub, monoNum]}>
                    OI {formatUsd(v.openInterestUsd, 0)} · Basis{' '}
                    {v.recomputedBasisBps !== null ? formatBps(v.recomputedBasisBps) : '—'}
                  </Text>
                </View>
                <View style={styles.rightCol}>
                  <Text style={[styles.venuePrice, monoNum]}>{formatUsd(v.price, 2)}</Text>
                  <Text style={[styles.venueDev, monoNum]}>{formatBps(v.deviationBps)}</Text>
                </View>
              </View>
            ))
          )}
          <Text style={styles.methodology}>
            {methodologyNote} Scores, rankings, and risk labels are computed by FairMark, not Coingecko API fields.
          </Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: 8, paddingTop: 4 },
  flex: { flex: 1 },
  rightCol: { alignItems: 'flex-end' },
  segmentWrap: {
    flexDirection: 'row',
    gap: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  segBtn: {
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  segBtnActive: { borderBottomColor: colors.text },
  segBtnTrap: { borderBottomColor: colors.crimson },
  segText: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 13 },
  segTextActive: { color: colors.text },
  segTextTrap: { color: colors.crimson },
  card: { paddingTop: 4, gap: 4 },
  trapCard: { paddingTop: 4, gap: 4 },
  trapLead: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12, lineHeight: 17, marginBottom: 4 },
  muted: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12, lineHeight: 17, paddingVertical: 8 },
  venueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  venueMarket: { color: colors.text, fontFamily: fonts.sansSemi, fontSize: 13 },
  venueSub: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 10, marginTop: 2 },
  trapReason: { color: colors.crimson, fontFamily: fonts.mono, fontSize: 10, marginTop: 2 },
  trapPrice: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 13 },
  venuePrice: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 13 },
  venueDev: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 10, marginTop: 2 },
  methodology: { color: colors.textMuted, fontFamily: fonts.sans, fontSize: 11, lineHeight: 16, marginTop: 8 },
})
