import Clipboard from '@react-native-clipboard/clipboard'
import { getAddMemoInstruction } from '@solana-program/memo'
import { lamports } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { Stack, useLocalSearchParams } from 'expo-router'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BellIcon, ShareIcon, StarIcon } from '@/components/icons'
import { MintCard } from '@/components/mint-card'
import { RwaHeroCard } from '@/components/rwa-hero-card'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { DetailSkeleton } from '@/components/skeleton-loader'
import { StickyTradeDock } from '@/components/sticky-trade-dock'
import { ToastBanner, type ToastMessage } from '@/components/toast-banner'
import { TradeSheet, type SwapPreset, type TxStage } from '@/components/trade-sheet'
import { VenueBreakdown } from '@/components/venue-breakdown'
import { colors, fonts, radii } from '@/constants/theme'
import { useNetwork } from '@/features/network/use-network'
import {
  buildSwapTransaction,
  computeSavingsUsd,
  fetchRwaDetail,
  fetchSwapQuote,
  SOL_MINT,
  USDC_MINT,
  type RankedSolanaMint,
} from '@/lib/api'
import { buildShareProofText } from '@/lib/share-proof'
import { getAlertRules, getPinnedRwas, saveAlertRule, saveAttestation, togglePinnedRwa } from '@/lib/storage'

const SWAP_PRESETS: SwapPreset[] = [
  { label: '$10', notionalUsd: 10, payMint: USDC_MINT, rawAmount: '10000000' },
  { label: '$50', notionalUsd: 50, payMint: USDC_MINT, rawAmount: '50000000' },
  { label: '$100', notionalUsd: 100, payMint: USDC_MINT, rawAmount: '100000000' },
  { label: '0.1 SOL', notionalUsd: 20, payMint: SOL_MINT, rawAmount: '100000000' },
]

const SLIPPAGE_STEPS = [50, 100, 200]

export default function RwaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const rwaId = (id || 'nvidia').toLowerCase()

  const { account, client, connect, sendTransactions, sendBase64Transaction } = useSeekerWallet()
  const { networks, selectedNetwork, setSelectedNetwork, getExplorerUrl } = useNetwork()

  const [selectedMint, setSelectedMint] = useState<RankedSolanaMint | null>(null)
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(1)
  const [slippageIdx, setSlippageIdx] = useState(1)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [isPinned, setIsPinned] = useState(false)
  const [hasAlert, setHasAlert] = useState(false)
  const [txStage, setTxStage] = useState<TxStage>('idle')
  const [txError, setTxError] = useState<string | null>(null)
  const [lastTxSig, setLastTxSig] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'mint') => {
    setToast({ id: Date.now(), text, tone })
  }, [])

  const detailQuery = useQuery({
    queryKey: ['fairmark-rwa', rwaId],
    queryFn: () => fetchRwaDetail(rwaId),
    refetchInterval: 30_000,
  })

  const data = detailQuery.data
  const rec = data?.reconciliation
  const bestMint = rec?.bestSolanaMint ?? null
  const activeMint = selectedMint ?? bestMint
  const preset = SWAP_PRESETS[selectedPresetIdx]
  const slippageBps = SLIPPAGE_STEPS[slippageIdx]
  const isDevnet = selectedNetwork.id === 'solana:devnet'

  const worstMintBps = useMemo(() => {
    const bpsList = (rec?.solanaMints ?? [])
      .map((m) => m.bpsVsConsensus)
      .filter((v): v is number => v !== null && Number.isFinite(v))
    return bpsList.length > 1 ? Math.max(...bpsList) : null
  }, [rec?.solanaMints])

  const bestSavingsPer100 = computeSavingsUsd(bestMint?.bpsVsConsensus, worstMintBps, 100)

  const preflightQuery = useQuery({
    queryKey: ['fairmark-preflight', rwaId, preset.notionalUsd],
    enabled: sheetOpen && preset.notionalUsd > 0,
    queryFn: () => fetchRwaDetail(rwaId, preset.notionalUsd),
    select: (payload) => payload.preflight ?? null,
    retry: 1,
  })

  const quoteQuery = useQuery({
    queryKey: ['fairmark-quote', activeMint?.solanaMint, preset.payMint, preset.rawAmount, slippageBps],
    enabled: sheetOpen && Boolean(activeMint?.solanaMint) && !isDevnet,
    queryFn: () =>
      fetchSwapQuote({
        inputMint: preset.payMint,
        outputMint: activeMint!.solanaMint,
        amount: preset.rawAmount,
        slippageBps,
      }),
    retry: 1,
  })

  useEffect(() => {
    getPinnedRwas().then((list) => setIsPinned(list.includes(rwaId)))
    getAlertRules().then((rules) => setHasAlert(rules.some((r) => r.rwaId === rwaId)))
  }, [rwaId])

  const handleTogglePin = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    const next = await togglePinnedRwa(rwaId)
    const nowPinned = next.includes(rwaId)
    setIsPinned(nowPinned)
    showToast(nowPinned ? 'Pinned to Seeker Home Widget' : 'Removed from Widget', nowPinned ? 'mint' : 'info')
  }

  const handleSetAlert = async () => {
    if (!data) return
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    await saveAlertRule({
      rwaId: data.id,
      symbol: data.symbol,
      maxBpsPremium: 25,
      minVolumeUsd: 250_000,
      createdAt: new Date().toISOString(),
    })
    setHasAlert(true)
    showToast(`Alert armed: ${data.symbol} ≤ +25 bps`, 'info')
  }

  const handleShareProof = async () => {
    if (!data) return
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    await Share.share({ message: buildShareProofText({ data, activeMint, savingsPer100: bestSavingsPer100 }) }).catch(
      () => {},
    )
  }

  const handleToggleCluster = () => {
    Haptics.selectionAsync().catch(() => {})
    const other = networks.find((n) => n.id !== selectedNetwork.id)
    if (other) {
      setSelectedNetwork(other)
      setTxStage('idle')
      setTxError(null)
    }
  }

  const handleConnect = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      await connect()
      showToast('Seed Vault connected', 'mint')
    } catch (err) {
      setTxStage('error')
      setTxError(err instanceof Error ? err.message : 'Wallet connection canceled')
    }
  }

  const handleDevnetAirdrop = async () => {
    if (!account) return
    try {
      setTxStage('confirming')
      setTxError(null)
      const sig = await client.rpc.requestAirdrop(account.address, lamports(1_000_000_000n)).send()
      setLastTxSig(String(sig))
      setTxStage('confirmed')
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } catch (err) {
      setTxStage('error')
      setTxError(err instanceof Error ? err.message : 'Devnet faucet rate limited')
    }
  }

  const handleJupiterSwap = async () => {
    if (!account || !activeMint || !quoteQuery.data) return
    try {
      setTxStage('signing')
      setTxError(null)
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
      const { swapTransaction } = await buildSwapTransaction({
        userPublicKey: account.address,
        quoteResponse: quoteQuery.data.rawQuote,
      })
      setTxStage('confirming')
      const sig = await sendBase64Transaction(swapTransaction)
      setLastTxSig(sig)
      setTxStage('confirmed')
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } catch (err) {
      setTxStage('error')
      setTxError(err instanceof Error ? err.message : 'Transaction rejected')
    }
  }

  const handleAttestOnChain = async () => {
    if (!data || !rec) return
    try {
      setTxStage('signing')
      setTxError(null)
      const activeAcc = account ?? (await connect())
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      const bestSym = activeMint?.symbol ?? data.symbol
      const bestBps = activeMint?.bpsVsConsensus ?? 0
      const memoPayload = `FAIRMARK|${data.symbol}|MARK=${rec.consensusMarkUsd.toFixed(2)}|DISP=${rec.dispersionPct.toFixed(2)}%|BEST=${bestSym}|BPS=${bestBps >= 0 ? '+' : ''}${bestBps.toFixed(1)}|VENUES=${rec.healthyVenueCount}|CG`
      const memoIx = getAddMemoInstruction({ memo: memoPayload })
      setTxStage('confirming')
      const sig = await sendTransactions([memoIx])
      setLastTxSig(sig)
      await saveAttestation({
        rwaId: data.id,
        symbol: data.symbol,
        consensusMarkUsd: rec.consensusMarkUsd,
        bestMintSymbol: bestSym,
        signature: sig,
        cluster: selectedNetwork.label,
        timestamp: new Date().toISOString(),
      })
      setTxStage('confirmed')
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      showToast(`Stamped by ${activeAcc.address.slice(0, 6)}…`, 'mint')
    } catch (err) {
      setTxStage('error')
      setTxError(err instanceof Error ? err.message : 'Ensure wallet has SOL for network fee')
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: data ? `${data.symbol} · FairMark` : 'FairMark Route',
          headerRight: () => (
            <View style={styles.headerIcons}>
              <Pressable
                onPress={() => void handleShareProof()}
                accessibilityRole="button"
                accessibilityLabel="Share live spread proof"
                style={styles.hdrBtn}
              >
                <ShareIcon size={18} color={colors.textSecondary} />
              </Pressable>
              <Pressable
                onPress={() => void handleTogglePin()}
                accessibilityRole="button"
                accessibilityLabel="Pin asset to home screen widget"
                style={styles.hdrBtn}
              >
                <StarIcon size={19} color={isPinned ? colors.emerald : colors.textSecondary} filled={isPinned} />
              </Pressable>
              <Pressable
                onPress={() => void handleSetAlert()}
                accessibilityRole="button"
                accessibilityLabel="Arm spread alert"
                style={styles.hdrBtn}
              >
                <BellIcon size={19} color={hasAlert ? colors.emerald : colors.textSecondary} active={hasAlert} />
              </Pressable>
            </View>
          ),
        }}
      />

      {detailQuery.isLoading ? (
        <DetailSkeleton />
      ) : detailQuery.isError || !data || !rec ? (
        <View style={styles.center}>
          <Text style={styles.errText}>
            {detailQuery.error instanceof Error ? detailQuery.error.message : 'Could not load reconciliation'}
          </Text>
          <Pressable onPress={() => void detailQuery.refetch()} style={styles.retryPill}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.scroll}
            refreshControl={
              <RefreshControl
                refreshing={detailQuery.isRefetching}
                onRefresh={() => {
                  void detailQuery.refetch()
                }}
                tintColor={colors.emerald}
              />
            }
          >
            <RwaHeroCard
              symbol={data.symbol}
              name={data.name}
              image={data.image}
              session={data.session}
              consensusMarkUsd={rec.consensusMarkUsd}
              dispersionPct={rec.dispersionPct}
              healthyVenueCount={rec.healthyVenueCount}
              minHealthyVenueUsd={rec.minHealthyVenueUsd}
              maxHealthyVenueUsd={rec.maxHealthyVenueUsd}
              change24hPct={data.tokenizedSummary.change24hPct}
              volume24hUsd={data.tokenizedSummary.volume24hUsd}
              marketCapUsd={data.tokenizedSummary.marketCapUsd}
              sparkline={data.sparkline}
              solanaMints={rec.solanaMints}
              symbolCollisions={rec.symbolCollisions}
              onHaptic={() => {
                Haptics.selectionAsync().catch(() => {})
              }}
            />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                SOLANA MINTS RANKED ({rec.solanaMintCount} ON SOLANA / {rec.totalIssuerTokenCount} GLOBAL)
              </Text>
              {rec.solanaMints.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.muted}>
                    No active Solana SPL mint indexed yet for {data.symbol}. Global venues below.
                  </Text>
                </View>
              ) : (
                rec.solanaMints.map((m, idx) => (
                  <MintCard
                    key={m.solanaMint}
                    mint={m}
                    rank={idx + 1}
                    selected={activeMint?.solanaMint === m.solanaMint}
                    savingsPer100={idx === 0 ? bestSavingsPer100 : null}
                    maxLiquidityUsd={Math.max(0, ...rec.solanaMints.map((x) => x.liquidityUsd ?? 0)) || null}
                    onSelect={() => {
                      Haptics.selectionAsync().catch(() => {})
                      setSelectedMint(m)
                    }}
                    onCopyMint={(copied) => {
                      Clipboard.setString(copied.solanaMint)
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
                      showToast(`Copied ${copied.symbol} mint address`, 'info')
                    }}
                  />
                ))
              )}
            </View>

            <VenueBreakdown
              healthyVenueCount={rec.healthyVenueCount}
              trapVenueCount={rec.trapVenueCount}
              venues={rec.venues}
              trapVenues={rec.trapVenues}
              methodologyNote={data.methodologyNote}
            />
          </ScrollView>

          <StickyTradeDock
            symbol={data.symbol}
            clusterLabel={selectedNetwork.label}
            activeMint={activeMint}
            coingeckoMode={data.coingeckoMode}
            onPressTrade={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
              setTxStage('idle')
              setTxError(null)
              setSheetOpen(true)
            }}
          />

          <TradeSheet
            visible={sheetOpen}
            onClose={() => setSheetOpen(false)}
            symbol={data.symbol}
            image={data.image}
            clusterLabel={selectedNetwork.label}
            isDevnet={isDevnet}
            onToggleCluster={handleToggleCluster}
            account={account}
            activeMint={activeMint}
            bestMint={bestMint}
            worstMintBps={worstMintBps}
            presets={SWAP_PRESETS}
            selectedPresetIdx={selectedPresetIdx}
            slippageBps={slippageBps}
            quoteLoading={quoteQuery.isLoading}
            quoteData={quoteQuery.data}
            preflight={preflightQuery.data ?? null}
            txStage={txStage}
            txError={txError}
            lastTxSig={lastTxSig}
            onSwitchToBestMint={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
              if (bestMint) setSelectedMint(bestMint)
            }}
            onSelectPreset={setSelectedPresetIdx}
            onCycleSlippage={() => {
              Haptics.selectionAsync().catch(() => {})
              setSlippageIdx((prev) => (prev + 1) % SLIPPAGE_STEPS.length)
            }}
            onConnect={() => void handleConnect()}
            onJupiterSwap={() => void handleJupiterSwap()}
            onAttest={() => void handleAttestOnChain()}
            onDevnetAirdrop={() => void handleDevnetAirdrop()}
            getExplorerUrl={getExplorerUrl}
          />
        </>
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  headerIcons: { flexDirection: 'row', gap: 4 },
  hdrBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  errText: { color: colors.crimson, fontFamily: fonts.sansMed, fontSize: 13, textAlign: 'center' },
  retryPill: { backgroundColor: colors.ctaBg, borderRadius: radii.pill, paddingHorizontal: 20, paddingVertical: 11 },
  retryText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 13 },
  scroll: { paddingHorizontal: 18, paddingTop: 10, gap: 18, paddingBottom: 28 },
  section: { gap: 10 },
  sectionTitle: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 11, letterSpacing: 0.9 },
  emptyBox: { backgroundColor: colors.surface, borderRadius: radii.md, padding: 14 },
  muted: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },
})
