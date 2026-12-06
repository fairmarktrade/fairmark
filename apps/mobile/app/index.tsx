import Clipboard from '@react-native-clipboard/clipboard'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BottomNav, type HomeTab } from '@/components/bottom-nav'
import { HomeCockpit } from '@/components/home-cockpit'
import { HomeHeader } from '@/components/home-header'
import { MARKET_SORT_MODES, MarketsPanel, type MarketAssetFilterId } from '@/components/markets-panel'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { MarketsSkeleton } from '@/components/skeleton-loader'
import { ToastBanner, type ToastMessage } from '@/components/toast-banner'
import { WalletPanel } from '@/components/wallet-panel'
import { DEFAULT_API_BASE_URL } from '@/constants/app-config'
import { colors } from '@/constants/theme'
import { useNetwork } from '@/features/network/use-network'
import { evaluateTriggeredAlerts } from '@/lib/alerts'
import { fetchMarkets, fetchWalletRwas, fetchWidgetSummary, formatBps, resolveSharedText } from '@/lib/api'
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

export default function HomeScreen() {
  const router = useRouter()
  const { account, connect, disconnect } = useSeekerWallet()
  const { networks, selectedNetwork, setSelectedNetwork, getExplorerUrl } = useNetwork()

  const [tab, setTab] = useState<HomeTab>('home')
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [assetType, setAssetType] = useState<MarketAssetFilterId>('all')
  const [sortIdx, setSortIdx] = useState(0)
  const [clipboardHit, setClipboardHit] = useState<{ text: string; rwaId: string; symbol: string } | null>(null)
  const [pinned, setPinned] = useState<string[]>(['nvidia', 'tesla', 'gold'])
  const [alerts, setAlerts] = useState<SpreadAlertRule[]>([])
  const [attestations, setAttestations] = useState<AttestationRecord[]>([])
  const [apiUrlInput, setApiUrlInput] = useState(DEFAULT_API_BASE_URL)
  const [walletConnectBusy, setWalletConnectBusy] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const notifiedAlertsRef = useRef<Set<string>>(new Set())

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'mint') => {
    setToast({ id: Date.now(), text, tone })
  }, [])

  const marketsQuery = useQuery({
    queryKey: ['fairmark-markets', search],
    queryFn: () => fetchMarkets(search, 'all'),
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

  useEffect(() => {
    const hits = evaluateTriggeredAlerts(alerts, dislocationsQuery.data?.items ?? [])
    for (const hit of hits) {
      const key = `${hit.rule.rwaId}:${hit.rule.maxBpsPremium}`
      if (notifiedAlertsRef.current.has(key)) continue
      notifiedAlertsRef.current.add(key)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
      showToast(
        `${hit.rule.symbol} alert hit: ${hit.bestMintSymbol} ${formatBps(hit.bestMintBps)} (<= +${hit.rule.maxBpsPremium} bps)`,
        'mint',
      )
      break
    }
  }, [alerts, dislocationsQuery.data?.items, showToast])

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
        <MarketsPanel
          markets={marketsQuery.data?.markets ?? []}
          pinned={pinned}
          search={search}
          searchOpen={searchOpen}
          assetType={assetType}
          sortIdx={sortIdx}
          isLoading={marketsQuery.isLoading}
          isError={marketsQuery.isError}
          errorMessage={marketsQuery.error instanceof Error ? marketsQuery.error.message : undefined}
          refreshing={marketsQuery.isRefetching}
          onChangeSearch={setSearch}
          onChangeAssetType={setAssetType}
          onCycleSort={() => setSortIdx((prev) => (prev + 1) % MARKET_SORT_MODES.length)}
          onOpenRwa={openRwa}
          onRefresh={() => {
            void marketsQuery.refetch()
            void dislocationsQuery.refetch()
          }}
          onRetry={() => void marketsQuery.refetch()}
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
})
