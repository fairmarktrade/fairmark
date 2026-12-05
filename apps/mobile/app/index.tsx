import Clipboard from '@react-native-clipboard/clipboard'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import React, { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CoinGeckoBadge, SessionBanner } from '@/components/coingecko-badge'
import { MarketRow } from '@/components/market-row'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { WalletPanel } from '@/components/wallet-panel'
import { DEFAULT_API_BASE_URL } from '@/constants/app-config'
import { colors } from '@/constants/theme'
import { useNetwork } from '@/features/network/use-network'
import { fetchMarkets, fetchWalletRwas, resolveSharedText } from '@/lib/api'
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

const QUICK_TICKERS = [
  { id: 'nvidia', label: 'NVDA' },
  { id: 'tesla', label: 'TSLA' },
  { id: 'gold', label: 'GOLD' },
  { id: 'apple', label: 'AAPL' },
  { id: 'spdr-s-p-500-etf-trust', label: 'SPY' },
  { id: 'anthropic', label: 'ANT' },
]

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

  const [tab, setTab] = useState<'markets' | 'wallet'>('markets')
  const [search, setSearch] = useState('')
  const [assetType, setAssetType] = useState('all')
  const [clipboardHit, setClipboardHit] = useState<{
    text: string
    rwaId: string
    symbol: string
  } | null>(null)
  const [pinned, setPinned] = useState<string[]>(['nvidia', 'tesla', 'gold'])
  const [alerts, setAlerts] = useState<SpreadAlertRule[]>([])
  const [attestations, setAttestations] = useState<AttestationRecord[]>([])
  const [apiUrlInput, setApiUrlInput] = useState(DEFAULT_API_BASE_URL)
  const [walletConnectBusy, setWalletConnectBusy] = useState(false)

  const marketsQuery = useQuery({
    queryKey: ['fairmark-markets', search, assetType],
    queryFn: () => fetchMarkets(search, assetType),
    refetchInterval: 45_000,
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

  const openRwa = (id: string) => {
    Haptics.selectionAsync().catch(() => {})
    router.push({ pathname: '/rwa/[id]', params: { id } })
  }

  const handleConnect = async () => {
    try {
      setWalletConnectBusy(true)
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      await connect()
    } catch (err) {
      Alert.alert('Seeker Connect', err instanceof Error ? err.message : 'Could not connect wallet')
    } finally {
      setWalletConnectBusy(false)
    }
  }

  const handleSaveApiUrl = async () => {
    await setStoredApiUrl(apiUrlInput)
    await marketsQuery.refetch()
    Alert.alert('Proxy Updated', `Connected to ${apiUrlInput || DEFAULT_API_BASE_URL}`)
  }

  const shortAddr = account?.address ? `${account.address.slice(0, 4)}…${account.address.slice(-4)}` : null

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>FAIRMARK</Text>
          <Text style={styles.tagline}>Best liquid Solana mint vs global consensus</Text>
        </View>
        <Pressable onPress={() => setTab(tab === 'markets' ? 'wallet' : 'markets')} style={styles.walletChip}>
          <View style={[styles.statusDot, { backgroundColor: account ? colors.emerald : colors.amber }]} />
          <Text style={styles.walletChipText}>{walletQuery.data?.identity?.skrDomain || shortAddr || 'Connect'}</Text>
        </Pressable>
      </View>

      <View style={styles.tabBar}>
        <Pressable onPress={() => setTab('markets')} style={[styles.tabBtn, tab === 'markets' && styles.tabBtnActive]}>
          <Text style={[styles.tabLabel, tab === 'markets' && styles.tabLabelActive]}>
            Markets ({marketsQuery.data?.count ?? '—'})
          </Text>
        </Pressable>
        <Pressable onPress={() => setTab('wallet')} style={[styles.tabBtn, tab === 'wallet' && styles.tabBtnActive]}>
          <Text style={[styles.tabLabel, tab === 'wallet' && styles.tabLabelActive]}>
            Seeker · {selectedNetwork.id === 'solana:devnet' ? 'Devnet' : 'Mainnet'}
          </Text>
        </Pressable>
      </View>

      {tab === 'markets' ? (
        <View style={styles.flex}>
          <View style={styles.controls}>
            <SessionBanner session={marketsQuery.data?.session} />

            {clipboardHit ? (
              <Pressable onPress={() => openRwa(clipboardHit.rwaId)} style={styles.clipboardBanner}>
                <Text style={styles.clipboardTitle}>CLIPBOARD DETECTED · ${clipboardHit.symbol}</Text>
                <Text style={styles.clipboardSub} numberOfLines={1}>
                  Tap to check cheapest Solana mint for “{clipboardHit.text}” →
                </Text>
              </Pressable>
            ) : null}

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search 1,909 tokenized stocks, ETFs, gold..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {QUICK_TICKERS.map((qt) => (
                <Pressable key={qt.id} onPress={() => openRwa(qt.id)} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>${qt.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.filterRow}>
              {ASSET_FILTERS.map((f) => (
                <Pressable
                  key={f.id}
                  onPress={() => setAssetType(f.id)}
                  style={[styles.filterPill, assetType === f.id && styles.filterPillActive]}
                >
                  <Text style={[styles.filterText, assetType === f.id && styles.filterTextActive]}>{f.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {marketsQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.emerald} size="large" />
              <Text style={styles.loadingText}>Loading CoinGecko RWA markets...</Text>
            </View>
          ) : marketsQuery.isError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>API Proxy Unreachable</Text>
              <Text style={styles.errorDetail}>
                {marketsQuery.error instanceof Error ? marketsQuery.error.message : 'Check FairMark API proxy'}
              </Text>
              <Text style={styles.errorHint}>
                Check internet / Private DNS connection or override API URL in the Seeker tab.
              </Text>
              <Pressable onPress={() => void marketsQuery.refetch()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={marketsQuery.data?.markets ?? []}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <MarketRow item={item} isPinned={pinned.includes(item.id)} onPress={() => openRwa(item.id)} />
              )}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={marketsQuery.isRefetching}
                  onRefresh={() => {
                    void marketsQuery.refetch()
                  }}
                  tintColor={colors.emerald}
                />
              }
            />
          )}
          <View style={styles.stickyAttribution}>
            <CoinGeckoBadge mode={marketsQuery.data?.coingeckoMode} compact />
          </View>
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
          alerts={alerts}
          attestations={attestations}
          apiUrlInput={apiUrlInput}
          coingeckoMode={marketsQuery.data?.coingeckoMode}
          onConnect={() => void handleConnect()}
          onDisconnect={() => void disconnect()}
          onSelectNetwork={setSelectedNetwork}
          onOpenRwa={openRwa}
          onRemoveAlert={(rwaId) => {
            void removeAlertRule(rwaId).then(setAlerts)
          }}
          onChangeApiUrl={setApiUrlInput}
          onSaveApiUrl={() => void handleSaveApiUrl()}
          getExplorerUrl={getExplorerUrl}
        />
      )}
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
  brand: { color: colors.text, fontSize: 20, fontWeight: '900', letterSpacing: 1.5 },
  tagline: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  walletChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  walletChipText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.surfaceElevated },
  tabLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  tabLabelActive: { color: colors.text },
  controls: { paddingHorizontal: 16, gap: 10, paddingBottom: 8 },
  clipboardBanner: {
    backgroundColor: colors.cyanBg,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.45)',
    borderRadius: 12,
    padding: 10,
    gap: 2,
  },
  clipboardTitle: { color: colors.cyan, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  clipboardSub: { color: colors.text, fontSize: 12, fontWeight: '600' },
  searchInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.text,
    fontSize: 14,
  },
  chipRow: { gap: 8, paddingVertical: 2 },
  quickChip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickChipText: { color: colors.emerald, fontSize: 12, fontWeight: '800' },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  filterPillActive: { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder },
  filterText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  filterTextActive: { color: colors.emerald, fontWeight: '800' },
  listContent: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  stickyAttribution: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    backgroundColor: colors.bg,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { color: colors.textSecondary, fontSize: 13 },
  errorBox: {
    margin: 16,
    padding: 16,
    backgroundColor: colors.crimsonBg,
    borderColor: colors.crimsonBorder,
    borderWidth: 1,
    borderRadius: 14,
    gap: 6,
  },
  errorTitle: { color: colors.crimson, fontSize: 15, fontWeight: '800' },
  errorDetail: { color: colors.text, fontSize: 12 },
  errorHint: { color: colors.textSecondary, fontSize: 11 },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: { color: colors.text, fontWeight: '700', fontSize: 12 },
})
