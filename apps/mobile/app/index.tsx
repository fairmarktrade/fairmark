import Clipboard from '@react-native-clipboard/clipboard'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BottomNav, type HomeTab } from '@/components/bottom-nav'
import { DislocationCarousel } from '@/components/dislocation-carousel'
import { MarketRow } from '@/components/market-row'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { MarketsSkeleton } from '@/components/skeleton-loader'
import { ToastBanner, type ToastMessage } from '@/components/toast-banner'
import { WalletPanel } from '@/components/wallet-panel'
import { WatchlistPanel } from '@/components/watchlist-panel'
import { DEFAULT_API_BASE_URL } from '@/constants/app-config'
import { colors, radii } from '@/constants/theme'
import { useNetwork } from '@/features/network/use-network'
import { fetchMarkets, fetchWalletRwas, fetchWidgetSummary, resolveSharedText } from '@/lib/api'
import {
  getAlertRules,
  getAttestations,
  getPinnedRwas,
  getStoredApiUrl,
  removeAlertRule,
  setStoredApiUrl,
  type AttestationRecord,
  type SpreadAlertRule,
} from '@/lib/storage'

const FEATURED_DISLOCATION_IDS = ['nvidia', 'tesla', 'gold', 'spdr-s-p-500-etf-trust']

const ASSET_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'stock', label: 'Stocks' },
  { id: 'etf', label: 'ETFs' },
  { id: 'commodity', label: 'Commodities' },
]

export default function HomeScreen() {
  const router = useRouter()
  const { account, connect, disconnect } = useSeekerWallet()
  const { networks, selectedNetwork, setSelectedNetwork, getExplorerUrl } = useNetwork()

  const [tab, setTab] = useState<HomeTab>('markets')
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [assetType, setAssetType] = useState('all')
  const [clipboardHit, setClipboardHit] = useState<{ text: string; rwaId: string; symbol: string } | null>(null)
  const [pinned, setPinned] = useState<string[]>(['nvidia', 'tesla', 'gold'])
  const [alerts, setAlerts] = useState<SpreadAlertRule[]>([])
  const [attestations, setAttestations] = useState<AttestationRecord[]>([])
  const [apiUrlInput, setApiUrlInput] = useState(DEFAULT_API_BASE_URL)
  const [walletConnectBusy, setWalletConnectBusy] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'mint') => {
    setToast({ id: Date.now(), text, tone })
  }, [])

  const marketsQuery = useQuery({
    queryKey: ['fairmark-markets', search, assetType],
    queryFn: () => fetchMarkets(search, assetType),
    refetchInterval: 45_000,
  })

  const dislocationsQuery = useQuery({
    queryKey: ['fairmark-dislocations'],
    queryFn: () => fetchWidgetSummary(FEATURED_DISLOCATION_IDS),
    refetchInterval: 60_000,
    retry: 1,
  })

  const walletQuery = useQuery({
    queryKey: ['fairmark-wallet', account?.address],
    enabled: Boolean(account?.address),
    queryFn: () => fetchWalletRwas(account!.address),
  })

  useEffect(() => {
    getPinnedRwas().then(setPinned)
    getAlertRules().then(setAlerts)
    getAttestations().then(setAttestations)
    getStoredApiUrl().then((u) => {
      if (u) setApiUrlInput(u)
    })

    Clipboard.getString()
      .then(async (clip) => {
        if (!clip || clip.length > 280) return
        if (!/\$[A-Za-z]{2,8}|\b(nvda|nvdax|tsla|tslax|aapl|gold|spy|xau|ant)\b/i.test(clip)) return
        const resolved = await resolveSharedText(clip)
        if (resolved.matchedRwa) {
          setClipboardHit({
            text: clip.slice(0, 48),
            rwaId: resolved.matchedRwa.id,
            symbol: resolved.matchedRwa.symbol.toUpperCase(),
          })
        }
      })
      .catch(() => {})
  }, [tab])

  const imageById = useMemo(() => {
    const map: Record<string, string | null> = {}
    for (const row of marketsQuery.data?.markets ?? []) {
      map[row.id] = row.image
    }
    return map
  }, [marketsQuery.data?.markets])

  const openRwa = (id: string) => {
    Haptics.selectionAsync().catch(() => {})
    router.push({ pathname: '/rwa/[id]', params: { id } })
  }

  const handleConnect = async () => {
    try {
      setWalletConnectBusy(true)
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      await connect()
      showToast('Seeker Seed Vault connected', 'mint')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Wallet connection canceled', 'amber')
    } finally {
      setWalletConnectBusy(false)
    }
  }

  const handleSaveApiUrl = async () => {
    await setStoredApiUrl(apiUrlInput)
    await marketsQuery.refetch()
    showToast(`Endpoint saved: ${apiUrlInput || DEFAULT_API_BASE_URL}`, 'info')
  }

  const shortAddr = account?.address ? `${account.address.slice(0, 4)}…${account.address.slice(-4)}` : null
  const session = marketsQuery.data?.session
  const isGap = session?.phase === 'WEEKEND_GAP' || session?.phase === 'DAILY_PAUSE'

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.brandCol}>
          <Text style={styles.brand}>FAIRMARK</Text>
          {session ? (
            <View style={styles.sessionPill}>
              <View style={[styles.dot, { backgroundColor: isGap ? colors.amber : colors.emerald }]} />
              <Text style={[styles.sessionText, { color: isGap ? colors.amber : colors.emerald }]}>
                {session.label.toUpperCase()} · {session.etTimeLabel}
              </Text>
            </View>
          ) : (
            <Text style={styles.tagline}>Solana RWA execution terminal</Text>
          )}
        </View>

        <View style={styles.headerActions}>
          {tab === 'markets' ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {})
                setSearchOpen((prev) => !prev)
                if (searchOpen) setSearch('')
              }}
              accessibilityRole="button"
              accessibilityLabel="Toggle asset search"
              style={[styles.iconBtn, (searchOpen || search.length > 0) && styles.iconBtnActive]}
            >
              <Text style={styles.iconBtnText}>{searchOpen ? '✕' : '⌕'}</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {})
              setTab('seeker')
            }}
            accessibilityRole="button"
            accessibilityLabel="Open Seeker wallet"
            style={styles.walletChip}
          >
            <View style={[styles.dot, { backgroundColor: account ? colors.emerald : colors.amber }]} />
            <Text style={styles.walletChipText}>{walletQuery.data?.identity?.skrDomain || shortAddr || 'Connect'}</Text>
          </Pressable>
        </View>
      </View>

      {tab === 'markets' ? (
        <View style={styles.flex}>
          <View style={styles.controls}>
            {searchOpen || search.length > 0 ? (
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search 1,909 tokenized stocks, ETFs, gold..."
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                autoFocus={searchOpen}
                autoCapitalize="none"
                autoCorrect={false}
              />
            ) : null}

            {clipboardHit ? (
              <Pressable onPress={() => openRwa(clipboardHit.rwaId)} style={styles.clipboardBanner}>
                <Text style={styles.clipboardTitle}>CLIPBOARD · ${clipboardHit.symbol}</Text>
                <Text style={styles.clipboardSub} numberOfLines={1}>
                  Check cheapest Solana mint for “{clipboardHit.text}” →
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.filterRow}>
              {ASSET_FILTERS.map((f) => (
                <Pressable
                  key={f.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {})
                    setAssetType(f.id)
                  }}
                  style={[styles.filterPill, assetType === f.id && styles.filterPillActive]}
                >
                  <Text style={[styles.filterText, assetType === f.id && styles.filterTextActive]}>{f.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {marketsQuery.isLoading ? (
            <MarketsSkeleton />
          ) : marketsQuery.isError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>Market Feed Unavailable</Text>
              <Text style={styles.errorDetail}>
                {marketsQuery.error instanceof Error ? marketsQuery.error.message : 'Unable to reach FairMark proxy'}
              </Text>
              <Text style={styles.errorHint}>
                Check internet / Private DNS connection or override API URL in the Seeker tab.
              </Text>
              <Pressable onPress={() => void marketsQuery.refetch()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Retry Feed</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={marketsQuery.data?.markets ?? []}
              keyExtractor={(item) => item.id}
              ListHeaderComponent={
                !search.trim() && assetType === 'all' ? (
                  <DislocationCarousel
                    items={dislocationsQuery.data?.items ?? []}
                    imageById={imageById}
                    onSelect={openRwa}
                  />
                ) : undefined
              }
              renderItem={({ item }) => (
                <MarketRow item={item} isPinned={pinned.includes(item.id)} onPress={() => openRwa(item.id)} />
              )}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={marketsQuery.isRefetching}
                  onRefresh={() => {
                    void marketsQuery.refetch()
                    void dislocationsQuery.refetch()
                  }}
                  tintColor={colors.emerald}
                />
              }
            />
          )}
        </View>
      ) : tab === 'watchlist' ? (
        <WatchlistPanel
          pinned={pinned}
          summaryItems={dislocationsQuery.data?.items ?? []}
          imageById={imageById}
          alerts={alerts}
          onOpenRwa={openRwa}
          onRemoveAlert={(rwaId) => {
            void removeAlertRule(rwaId).then((next) => {
              setAlerts(next)
              showToast('Spread alert removed', 'info')
            })
          }}
          onBrowseMarkets={() => setTab('markets')}
        />
      ) : (
        <WalletPanel
          account={account}
          shortAddr={shortAddr}
          walletData={walletQuery.data}
          walletLoading={walletQuery.isLoading}
          walletConnectBusy={walletConnectBusy}
          networks={networks}
          selectedNetwork={selectedNetwork}
          alerts={alerts}
          attestations={attestations}
          apiUrlInput={apiUrlInput}
          coingeckoMode={marketsQuery.data?.coingeckoMode}
          onConnect={() => void handleConnect()}
          onDisconnect={() => {
            void disconnect()
            showToast('Wallet disconnected', 'info')
          }}
          onSelectNetwork={(net) => {
            setSelectedNetwork(net)
            showToast(`Switched to ${net.label}`, 'info')
          }}
          onOpenRwa={openRwa}
          onRemoveAlert={(rwaId) => {
            void removeAlertRule(rwaId).then(setAlerts)
          }}
          onChangeApiUrl={setApiUrlInput}
          onSaveApiUrl={() => void handleSaveApiUrl()}
          getExplorerUrl={getExplorerUrl}
        />
      )}

      <BottomNav
        activeTab={tab}
        watchlistCount={pinned.length + alerts.length}
        coingeckoMode={marketsQuery.data?.coingeckoMode}
        onSelect={(next) => {
          Haptics.selectionAsync().catch(() => {})
          setTab(next)
        }}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  brandCol: { gap: 3 },
  brand: { color: colors.text, fontSize: 19, fontWeight: '900', letterSpacing: 1.4 },
  tagline: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  sessionPill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sessionText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: { backgroundColor: colors.surfaceElevated, borderColor: colors.emeraldBorder },
  iconBtnText: { color: colors.text, fontSize: 17, fontWeight: '700' },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: radii.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  walletChipText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  controls: { paddingHorizontal: 16, gap: 10, paddingBottom: 10 },
  searchInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.text,
    fontSize: 14,
  },
  clipboardBanner: {
    backgroundColor: colors.cyanBg,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  clipboardTitle: { color: colors.cyan, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  clipboardSub: { color: colors.text, fontSize: 12, fontWeight: '600' },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  filterPillActive: { backgroundColor: colors.emeraldBg },
  filterText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: colors.emerald, fontWeight: '800' },
  listContent: { paddingHorizontal: 16, paddingBottom: 16, gap: 8 },
  errorBox: {
    margin: 16,
    padding: 18,
    backgroundColor: colors.surface,
    borderColor: colors.crimsonBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    gap: 6,
  },
  errorTitle: { color: colors.crimson, fontSize: 15, fontWeight: '800' },
  errorDetail: { color: colors.text, fontSize: 12, lineHeight: 17 },
  errorHint: { color: colors.textSecondary, fontSize: 12 },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: colors.emerald,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radii.pill,
  },
  retryText: { color: colors.emeraldInk, fontWeight: '800', fontSize: 12 },
})
