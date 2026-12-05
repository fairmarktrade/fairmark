import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import React, { useEffect } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CoinGeckoBadge } from '@/components/coingecko-badge'
import { colors, radii } from '@/constants/theme'
import { resolveSharedText } from '@/lib/api'

export default function ResolveSharedScreen() {
  const { text } = useLocalSearchParams<{ text?: string }>()
  const router = useRouter()
  const queryText = (text || '').trim()

  const resolveQuery = useQuery({
    queryKey: ['fairmark-resolve', queryText],
    enabled: Boolean(queryText),
    queryFn: () => resolveSharedText(queryText),
  })

  useEffect(() => {
    const matched = resolveQuery.data?.matchedRwa
    if (matched) {
      router.replace({ pathname: '/rwa/[id]', params: { id: matched.id } })
    }
  }, [resolveQuery.data, router])

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.box}>
        <Text style={styles.kicker}>ANDROID SHARE SHEET · FAIRMARK RESOLVER</Text>
        <Text style={styles.sharedText} numberOfLines={3}>
          “{queryText || 'No text received'}”
        </Text>

        {resolveQuery.isLoading ? (
          <View style={styles.row}>
            <ActivityIndicator color={colors.emerald} />
            <Text style={styles.muted}>Matching ticker across 1,909 CoinGecko RWAs...</Text>
          </View>
        ) : resolveQuery.data?.candidates?.length ? (
          resolveQuery.data.candidates.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => router.replace({ pathname: '/rwa/[id]', params: { id: c.id } })}
              style={styles.candidate}
            >
              <Text style={styles.candSym}>{c.symbol.toUpperCase()}</Text>
              <Text style={styles.candName}>{c.name}</Text>
            </Pressable>
          ))
        ) : (
          <View style={{ gap: 10 }}>
            <Text style={styles.muted}>No direct tokenized stock match found in shared text.</Text>
            <Pressable onPress={() => router.replace('/')} style={styles.btn}>
              <Text style={styles.btnText}>Browse All Markets</Text>
            </Pressable>
          </View>
        )}

        <CoinGeckoBadge />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 16 },
  box: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.lg,
    padding: 20,
    gap: 14,
  },
  kicker: { color: colors.emerald, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  sharedText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  muted: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  candidate: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: 13,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  candSym: { color: colors.emerald, fontWeight: '800', fontSize: 14 },
  candName: { color: colors.text, fontSize: 13 },
  btn: {
    backgroundColor: colors.emerald,
    paddingVertical: 13,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  btnText: { color: colors.emeraldInk, fontWeight: '900', fontSize: 14 },
})
