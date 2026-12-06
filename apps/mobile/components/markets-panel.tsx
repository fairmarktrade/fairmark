import * as Haptics from 'expo-haptics'
import React, { useMemo, useRef, useState, type ComponentRef } from 'react'
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import { MarketRow } from '@/components/market-row'
import { MarketsSkeleton } from '@/components/skeleton-loader'
import { colors, fonts, radii } from '@/constants/theme'
import type { RwaMarketRow } from '@/lib/api'

export const MARKET_ASSET_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'stock', label: 'Stocks' },
  { id: 'etf', label: 'ETFs' },
  { id: 'commodity', label: 'Commodities' },
] as const

export type MarketAssetFilterId = (typeof MARKET_ASSET_FILTERS)[number]['id']

export const MARKET_SORT_MODES = [
  { id: 'vol', label: 'Vol ▾' },
  { id: 'cap', label: 'Cap ▾' },
  { id: 'movers', label: '24h ▾' },
] as const

export type MarketSortMode = (typeof MARKET_SORT_MODES)[number]['id']

interface MarketsPanelProps {
  markets: RwaMarketRow[]
  pinned: string[]
  search: string
  searchOpen: boolean
  assetType: MarketAssetFilterId
  sortIdx: number
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  refreshing: boolean
  onChangeSearch: (value: string) => void
  onChangeAssetType: (next: MarketAssetFilterId) => void
  onCycleSort: () => void
  onOpenRwa: (id: string) => void
  onRefresh: () => void
  onRetry: () => void
}

export function resolveSwipedAssetType(offsetX: number, pageWidth: number): MarketAssetFilterId {
  if (!pageWidth || pageWidth <= 0) return MARKET_ASSET_FILTERS[0].id
  const rawIndex = Math.round(offsetX / pageWidth)
  const clampedIdx = Math.max(0, Math.min(MARKET_ASSET_FILTERS.length - 1, rawIndex))
  return MARKET_ASSET_FILTERS[clampedIdx].id
}

function sortMarkets(items: RwaMarketRow[], sortMode: MarketSortMode): RwaMarketRow[] {
  return [...items].sort((a, b) => {
    if (sortMode === 'cap') return (b.marketCapUsd ?? 0) - (a.marketCapUsd ?? 0)
    if (sortMode === 'movers') return Math.abs(b.change24hPct ?? 0) - Math.abs(a.change24hPct ?? 0)
    return (b.volume24hUsd ?? 0) - (a.volume24hUsd ?? 0)
  })
}

export function MarketsPanel({
  markets,
  pinned,
  search,
  searchOpen,
  assetType,
  sortIdx,
  isLoading,
  isError,
  errorMessage,
  refreshing,
  onChangeSearch,
  onChangeAssetType,
  onCycleSort,
  onOpenRwa,
  onRefresh,
  onRetry,
}: MarketsPanelProps) {
  const { width: windowWidth } = useWindowDimensions()
  const [pagerWidth, setPagerWidth] = useState(windowWidth)
  const pagerRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const sortMode: MarketSortMode = MARKET_SORT_MODES[sortIdx].id
  const activeIdx = Math.max(
    0,
    MARKET_ASSET_FILTERS.findIndex((f) => f.id === assetType),
  )

  const pages = useMemo(() => {
    const sorted = sortMarkets(markets, sortMode)
    return MARKET_ASSET_FILTERS.map((filter) => ({
      ...filter,
      items: filter.id === 'all' ? sorted : sorted.filter((item) => (item.assetType || '').toLowerCase() === filter.id),
    }))
  }, [markets, sortMode])

  const handleSelectTab = (filterId: MarketAssetFilterId, idx: number) => {
    Haptics.selectionAsync().catch(() => {})
    onChangeAssetType(filterId)
    if (pagerWidth > 0) {
      pagerRef.current?.scrollTo({ x: idx * pagerWidth, y: 0, animated: true })
    }
  }

  const syncSwipedPage = (offsetX: number, layoutWidth?: number) => {
    const width = layoutWidth || pagerWidth
    if (!width) return
    const nextFilter = resolveSwipedAssetType(offsetX, width)
    if (nextFilter !== assetType) {
      Haptics.selectionAsync().catch(() => {})
      onChangeAssetType(nextFilter)
    }
  }

  const handleSwipeEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    syncSwipedPage(event.nativeEvent.contentOffset.x, event.nativeEvent.layoutMeasurement?.width)
  }

  const handleDragEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const vx = event.nativeEvent.velocity?.x ?? 0
    if (Math.abs(vx) < 0.05) {
      syncSwipedPage(event.nativeEvent.contentOffset.x, event.nativeEvent.layoutMeasurement?.width)
    }
  }

  return (
    <View style={styles.flex}>
      <View style={styles.controls}>
        {searchOpen || search.length > 0 ? (
          <TextInput
            value={search}
            onChangeText={onChangeSearch}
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
            {MARKET_ASSET_FILTERS.map((f, idx) => (
              <Pressable
                key={f.id}
                onPress={() => handleSelectTab(f.id, idx)}
                accessibilityRole="tab"
                accessibilityState={{ selected: assetType === f.id }}
                style={[styles.filterPill, assetType === f.id && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, assetType === f.id && styles.filterTextActive]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {})
              onCycleSort()
            }}
            accessibilityRole="button"
            accessibilityLabel="Cycle market sort order"
            style={styles.sortPill}
          >
            <Text style={styles.sortText}>{MARKET_SORT_MODES[sortIdx].label}</Text>
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <MarketsSkeleton />
      ) : isError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Market Feed Unavailable</Text>
          <Text style={styles.errorDetail}>{errorMessage || 'Unable to reach FairMark proxy'}</Text>
          <Text style={styles.errorHint}>
            Check internet / Private DNS connection or override API URL in the Seeker tab.
          </Text>
          <Pressable onPress={onRetry} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry Feed</Text>
          </Pressable>
        </View>
      ) : (
        <View
          style={styles.flex}
          onLayout={(e) => {
            const nextW = Math.round(e.nativeEvent.layout.width)
            if (nextW > 0 && nextW !== pagerWidth) {
              setPagerWidth(nextW)
              pagerRef.current?.scrollTo({ x: activeIdx * nextW, y: 0, animated: false })
            }
          }}
        >
          <ScrollView
            ref={pagerRef}
            testID="markets-swipe-pager"
            horizontal
            pagingEnabled
            nestedScrollEnabled
            directionalLockEnabled
            overScrollMode="never"
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            keyboardDismissMode="on-drag"
            scrollEventThrottle={16}
            onScrollEndDrag={handleDragEnd}
            onMomentumScrollEnd={handleSwipeEnd}
            contentOffset={{ x: activeIdx * pagerWidth, y: 0 }}
          >
            {pages.map((page) => (
              <View key={page.id} style={[styles.page, { width: pagerWidth }]}>
                <FlatList
                  data={page.items}
                  keyExtractor={(item) => `${page.id}-${item.id}`}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <MarketRow item={item} isPinned={pinned.includes(item.id)} onPress={() => onOpenRwa(item.id)} />
                  )}
                  ListEmptyComponent={
                    <View style={styles.emptyBox}>
                      <Text style={styles.emptyTitle}>No {page.label.toLowerCase()} found</Text>
                      <Text style={styles.emptySub}>
                        {search.trim()
                          ? `No ${page.label.toLowerCase()} matching "${search.trim()}". Swipe to check other categories.`
                          : `Pull down to refresh live CoinGecko RWA markets.`}
                      </Text>
                    </View>
                  }
                  contentContainerStyle={styles.listContent}
                  refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />
                  }
                />
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  controls: { paddingHorizontal: 18, gap: 10 },
  searchInput: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.text,
    fontFamily: fonts.sansMed,
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
    gap: 8,
  },
  filterGroup: { flexDirection: 'row', gap: 16, flexShrink: 1 },
  filterPill: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  filterPillActive: { borderBottomColor: colors.text },
  filterText: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 13 },
  filterTextActive: { color: colors.text },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    marginBottom: 4,
  },
  sortText: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
  page: { flex: 1 },
  listContent: { paddingBottom: 20 },
  emptyBox: { paddingHorizontal: 20, paddingVertical: 44, gap: 6 },
  emptyTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 16 },
  emptySub: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 13, lineHeight: 19 },
  errorBox: {
    margin: 18,
    padding: 18,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.crimsonBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.md,
    gap: 6,
  },
  errorTitle: { color: colors.crimson, fontFamily: fonts.display, fontSize: 15 },
  errorDetail: { color: colors.text, fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },
  errorHint: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12 },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: colors.ctaBg,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.pill,
  },
  retryText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 12 },
})
