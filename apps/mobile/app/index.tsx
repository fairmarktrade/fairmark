import Clipboard from '@react-native-clipboard/clipboard'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BottomNav, type HomeTab } from '@/components/bottom-nav'
import { DislocationCarousel } from '@/components/dislocation-carousel'
import { HomeCockpit } from '@/components/home-cockpit'
import { HomeHeader } from '@/components/home-header'
import { MarketRow } from '@/components/market-row'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { MarketsSkeleton } from '@/components/skeleton-loader'
import { ToastBanner, type ToastMessage } from '@/components/toast-banner'
import { WalletPanel } from '@/components/wallet-panel'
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

const FEATURED_DISLOCATION_IDS = ['nvidia', 'gold', 'tesla', 'circle-internet-group', 'spacex']

const ASSET_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'stock', label: 'Stocks' },
  { id: 'etf', label: 'ETFs' },
  { id: 'commodity', label: 'Commodities' },
]

const SORT_MODES = [
  { id: 'vol', label: 'Vol ▾' },
  { id: 'cap', label: 'Cap ▾' },
  { id: 'movers', label: '24h ▾' },
] as const

type SortMode = (typeof SORT_MODES)[number]['id']

export default function HomeScreen() {
  const router = useRouter()
  const { account, connect, disconnect } = useSeekerWallet()
  const { networks, selectedNetwork, setSelectedNetwork, getExplorerUrl } = useNetwork()

  const [tab, setTab] = useState<HomeTab>('home')
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [assetType, setAssetType] = useState('all')
  const [sortIdx, setSortIdx] = useState(0)
  const sortMode: SortMode = SORT_MODES[sortIdx].id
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
    refetchInterval: 20_000,
  })

  const dislocationsQuery = useQuery({
    queryKey: ['fairmark-dislocations'],
    queryFn: () => fetchWidgetSummary(FEATURED_DISLOCATION_IDS),
    refetchInterval: 15_000,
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
    await Promise.all([marketsQuery.refetch(), dislocationsQuery.refetch()])
    showToast(`Endpoint saved: ${apiUrlInput || DEFAULT_API_BASE_URL}`, 'info')
  }

  const shortAddr = account?.address ? `${account.address.slice(0, 4)}…${account.address.slice(-4)}` : null
  const lastSyncedAt = Math.max(marketsQuery.dataUpdatedAt ?? 0, dislocationsQuery.dataUpdatedAt ?? 0)

  const openMarketsTab = (focusSearch = false) => {
    Haptics.selectionAsync().catch(() => {})
    setTab('markets')
    if (focusSearch) setSearchOpen(true)
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <HomeHeader
        session={marketsQuery.data?.session ?? dislocationsQuery.data?.session}
        showSearchToggle={tab === 'home' || tab === 'markets'}
        searchActive={tab === 'markets' && (searchOpen || search.length > 0)}
        walletConnected={Boolean(account)}
        walletLabel={walletQuery.data?.identity?.skrDomain || shortAddr || 'Connect'}
        onToggleSearch={() => {
          Haptics.selectionAsync().catch(() => {})
          if (tab !== 'markets') {
            setTab('markets')
            setSearchOpen(true)
            return
          }
          setSearchOpen((prev) => !prev)
          if (searchOpen) setSearch('')
        }}
        onPressWallet={() => {
          Haptics.selectionAsync().catch(() => {})
          setTab('seeker')
        }}
      />

      {tab === 'home' ? (
        marketsQuery.isLoading && dislocationsQuery.isLoading ? (
          <MarketsSkeleton />
        ) : (
          <HomeCockpit
            session={marketsQuery.data?.session ?? dislocationsQuery.data?.session}
            markets={marketsQuery.data?.markets ?? []}
            summaryItems={dislocationsQuery.data?.items ?? []}
            imageById={imageById}
            pinned={pinned}
            alerts={alerts}
            walletConnected={Boolean(account)}
            walletData={walletQuery.data}
            clipboardHit={clipboardHit}
            lastSyncedAt={lastSyncedAt}
            refreshing={marketsQuery.isRefetching || dislocationsQuery.isRefetching}
            onRefresh={() => {
              void marketsQuery.refetch()
              void dislocationsQuery.refetch()
              if (account?.address) void walletQuery.refetch()
            }}
            onOpenRwa={openRwa}
            onOpenMarkets={openMarketsTab}
            onOpenSeeker={() => {
              Haptics.selectionAsync().catch(() => {})
              setTab('seeker')
            }}
            onRemoveAlert={(rwaId) => {
              void removeAlertRule(rwaId).then((next) => {
                setAlerts(next)
                showToast('Spread alert removed', 'info')
              })
            }}
          />
        )
      ) : tab === 'markets' ? (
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

            <View style={styles.filterRow}>
              <View style={styles.filterGroup}>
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
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {})
                  setSortIdx((prev) => (prev + 1) % SORT_MODES.length)
                }}
                accessibilityRole="button"
                accessibilityLabel="Cycle market sort order"
                style={styles.sortPill}
              >
                <Text style={styles.sortText}>{SORT_MODES[sortIdx].label}</Text>
              </Pressable>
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
              data={[...(marketsQuery.data?.markets ?? [])].sort((a, b) => {
                if (sortMode === 'cap') return (b.marketCapUsd ?? 0) - (a.marketCapUsd ?? 0)
                if (sortMode === 'movers') return Math.abs(b.change24hPct ?? 0) - Math.abs(a.change24hPct ?? 0)
                return (b.volume24hUsd ?? 0) - (a.volume24hUsd ?? 0)
              })}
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
      ) : (
        <WalletPanel
          account={account}
          shortAddr={shortAddr}
          walletData={walletQuery.data}
          walletLoading={walletQuery.isLoading}
          walletConnectBusy={walletConnectBusy}
          networks={networks}
          selectedNetwork={selectedNetwork}
          attestations={attestations}
          apiUrlInput={apiUrlInput}
          onConnect={() => void handleConnect()}
          onDisconnect={() => {
            void disconnect()
            showToast('Wallet disconnected', 'info')
          }}
          onSelectNetwork={(net) => {
            setSelectedNetwork(net)
            showToast(`Switched to ${net.label}`, 'info')
          }}
          onChangeApiUrl={setApiUrlInput}
          onSaveApiUrl={() => void handleSaveApiUrl()}
          getExplorerUrl={getExplorerUrl}
        />
      )}

      <BottomNav
        activeTab={tab}
        alertCount={alerts.length}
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
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  filterGroup: { flexDirection: 'row', gap: 5, flexShrink: 1 },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  filterPillActive: { backgroundColor: colors.emeraldBg },
  filterText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: colors.emerald, fontWeight: '800' },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  sortText: { color: colors.text, fontSize: 11, fontWeight: '800' },
  listContent: { paddingBottom: 16 },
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
