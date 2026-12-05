import { getAddMemoInstruction } from '@solana-program/memo'
import { lamports } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { Stack, useLocalSearchParams } from 'expo-router'
import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CoinGeckoBadge, SessionBanner } from '@/components/coingecko-badge'
import { ExecutionPanel, type SwapPreset } from '@/components/execution-panel'
import { MintCard } from '@/components/mint-card'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { Sparkline } from '@/components/sparkline'
import { VenueBreakdown } from '@/components/venue-breakdown'
import { colors, monoNum } from '@/constants/theme'
import { useNetwork } from '@/features/network/use-network'
import {
  buildSwapTransaction,
  fetchRwaDetail,
  fetchSwapQuote,
  formatUsd,
  SOL_MINT,
  USDC_MINT,
  type RankedSolanaMint,
} from '@/lib/api'
import { getAlertRules, getPinnedRwas, saveAlertRule, saveAttestation, togglePinnedRwa } from '@/lib/storage'

const SWAP_PRESETS: SwapPreset[] = [
  { label: '$10 USDC', payMint: USDC_MINT, rawAmount: '10000000' },
  { label: '$50 USDC', payMint: USDC_MINT, rawAmount: '50000000' },
  { label: '0.1 SOL', payMint: SOL_MINT, rawAmount: '100000000' },
]

export default function RwaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const rwaId = (id || 'nvidia').toLowerCase()

  const { account, client, connect, sendTransactions, sendBase64Transaction } = useSeekerWallet()
  const { selectedNetwork, getExplorerUrl } = useNetwork()

  const [selectedMint, setSelectedMint] = useState<RankedSolanaMint | null>(null)
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0)
  const [isPinned, setIsPinned] = useState(false)
  const [hasAlert, setHasAlert] = useState(false)
  const [txBusy, setTxBusy] = useState(false)
  const [lastTxSig, setLastTxSig] = useState<string | null>(null)

  const detailQuery = useQuery({
    queryKey: ['fairmark-rwa', rwaId],
    queryFn: () => fetchRwaDetail(rwaId),
    refetchInterval: 30_000,
  })

  const data = detailQuery.data
  const rec = data?.reconciliation
  const activeMint = selectedMint ?? rec?.bestSolanaMint ?? null
  const preset = SWAP_PRESETS[selectedPresetIdx]
  const isDevnet = selectedNetwork.id === 'solana:devnet'

  const quoteQuery = useQuery({
    queryKey: ['fairmark-quote', activeMint?.solanaMint, preset.payMint, preset.rawAmount],
    enabled: Boolean(activeMint?.solanaMint) && !isDevnet,
    queryFn: () =>
      fetchSwapQuote({
        inputMint: preset.payMint,
        outputMint: activeMint!.solanaMint,
        amount: preset.rawAmount,
        slippageBps: 100,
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
    setIsPinned(next.includes(rwaId))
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
    Alert.alert(
      'Spread Alert Armed',
      `FairMark will flag ${data.symbol} whenever a verified liquid Solana mint trades within +25 bps of global consensus.`,
    )
  }

  const handleDevnetAirdrop = async () => {
    if (!account) {
      Alert.alert('Connect First', 'Connect your wallet before requesting Devnet SOL.')
      return
    }
    try {
      setTxBusy(true)
      const sig = await client.rpc.requestAirdrop(account.address, lamports(1_000_000_000n)).send()
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      Alert.alert('Devnet SOL Requested', `Airdrop signature: ${String(sig).slice(0, 14)}…`)
    } catch (err) {
      Alert.alert('Faucet Rate Limited', err instanceof Error ? err.message : 'Try faucet.solana.com for devnet SOL')
    } finally {
      setTxBusy(false)
    }
  }

  const handleJupiterSwap = async () => {
    if (!account) {
      await connect()
      return
    }
    if (!activeMint || !quoteQuery.data) {
      Alert.alert('Quote Unavailable', 'Wait for Jupiter route quote to load first.')
      return
    }
    try {
      setTxBusy(true)
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
      const { swapTransaction } = await buildSwapTransaction({
        userPublicKey: account.address,
        quoteResponse: quoteQuery.data.rawQuote,
      })
      const sig = await sendBase64Transaction(swapTransaction)
      setLastTxSig(sig)
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      Alert.alert('Swap Sent via Seed Vault', `Confirmed ${activeMint.symbol}.\nTx: ${sig.slice(0, 14)}…`)
    } catch (err) {
      Alert.alert('Swap Failed', err instanceof Error ? err.message : 'Transaction rejected')
    } finally {
      setTxBusy(false)
    }
  }

  const handleAttestOnChain = async () => {
    if (!data || !rec) return
    try {
      setTxBusy(true)
      const activeAcc = account ?? (await connect())
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      const bestSym = activeMint?.symbol ?? data.symbol
      const bestBps = activeMint?.bpsVsConsensus ?? 0
      const memoPayload = `FAIRMARK|${data.symbol}|MARK=${rec.consensusMarkUsd.toFixed(2)}|DISP=${rec.dispersionPct.toFixed(2)}%|BEST=${bestSym}|BPS=${bestBps >= 0 ? '+' : ''}${bestBps.toFixed(1)}|VENUES=${rec.healthyVenueCount}|CG`
      const memoIx = getAddMemoInstruction({ memo: memoPayload })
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
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      Alert.alert('FairMark Proof Stamped', `Signer: ${activeAcc.address.slice(0, 6)}…\n${memoPayload}`)
    } catch (err) {
      Alert.alert('Attestation Failed', err instanceof Error ? err.message : 'Ensure wallet has tiny SOL for tx fee')
    } finally {
      setTxBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen options={{ title: data ? `${data.symbol} · FairMark` : 'FairMark Route' }} />

      {detailQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.emerald} size="large" />
          <Text style={styles.muted}>Reconciling CoinGecko issuers & global venues...</Text>
        </View>
      ) : detailQuery.isError || !data || !rec ? (
        <View style={styles.center}>
          <Text style={styles.errText}>
            {detailQuery.error instanceof Error ? detailQuery.error.message : 'Could not load reconciliation'}
          </Text>
          <Pressable onPress={() => void detailQuery.refetch()} style={styles.secondaryBtn}>
            <Text style={styles.secondaryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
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
          <SessionBanner session={data.session} />

          <View style={styles.heroCard}>
            <View style={styles.heroTop}>
              <View>
                <Text style={styles.heroKicker}>GLOBAL CONSENSUS MARK</Text>
                <Text style={[styles.heroPrice, monoNum]}>{formatUsd(rec.consensusMarkUsd, 2)}</Text>
              </View>
              <View style={styles.dispersionBadge}>
                <Text style={[styles.dispersionNum, monoNum]}>{rec.dispersionPct.toFixed(2)}%</Text>
                <Text style={styles.dispersionLabel}>SPREAD</Text>
              </View>
            </View>

            <Text style={styles.headlineStat}>{rec.headlineStat}</Text>
            <Sparkline points={data.sparkline} height={46} />

            <View style={styles.quickActionRow}>
              <Pressable onPress={() => void handleTogglePin()} style={styles.pillBtn}>
                <Text style={[styles.pillBtnText, isPinned && { color: colors.emerald }]}>
                  {isPinned ? 'Pinned to Widget' : 'Pin to Widget'}
                </Text>
              </Pressable>
              <Pressable onPress={() => void handleSetAlert()} style={styles.pillBtn}>
                <Text style={[styles.pillBtnText, hasAlert && { color: colors.cyan }]}>
                  {hasAlert ? 'Alert Armed' : 'Set Spread Alert'}
                </Text>
              </Pressable>
            </View>
          </View>

          {rec.symbolCollisions.length > 0 ? (
            <View style={styles.warningCard}>
              <Text style={styles.warningTitle}>SYMBOL COLLISION DETECTED</Text>
              {rec.symbolCollisions.map((col) => (
                <Text key={col.symbol} style={styles.warningText}>
                  {col.count} separate issuers publish identical ticker `{col.symbol}`: {col.issuers.join(', ')}. Verify
                  Solana mint address below.
                </Text>
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Solana Mints Ranked ({rec.solanaMintCount} on Solana / {rec.totalIssuerTokenCount} global)
            </Text>

            {rec.solanaMints.length === 0 ? (
              <View style={styles.card}>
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
                  onSelect={() => {
                    Haptics.selectionAsync().catch(() => {})
                    setSelectedMint(m)
                  }}
                />
              ))
            )}
          </View>

          <ExecutionPanel
            clusterLabel={selectedNetwork.label}
            isDevnet={isDevnet}
            account={account}
            symbol={data.symbol}
            activeMint={activeMint}
            presets={SWAP_PRESETS}
            selectedPresetIdx={selectedPresetIdx}
            quoteLoading={quoteQuery.isLoading}
            quoteData={quoteQuery.data}
            txBusy={txBusy}
            lastTxSig={lastTxSig}
            onConnect={() => void connect()}
            onSelectPreset={setSelectedPresetIdx}
            onJupiterSwap={() => void handleJupiterSwap()}
            onAttest={() => void handleAttestOnChain()}
            onDevnetAirdrop={() => void handleDevnetAirdrop()}
            getExplorerUrl={getExplorerUrl}
          />

          <VenueBreakdown
            healthyVenueCount={rec.healthyVenueCount}
            trapVenueCount={rec.trapVenueCount}
            venues={rec.venues}
            trapVenues={rec.trapVenues}
            methodologyNote={data.methodologyNote}
          />

          <CoinGeckoBadge mode={data.coingeckoMode} />
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 10 },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  muted: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
  errText: { color: colors.crimson, fontSize: 14, textAlign: 'center' },
  heroCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroKicker: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroPrice: { color: colors.text, fontSize: 34, fontWeight: '900', marginTop: 2 },
  dispersionBadge: {
    backgroundColor: colors.amberBg,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  dispersionNum: { color: colors.amber, fontSize: 15, fontWeight: '900' },
  dispersionLabel: { color: colors.amber, fontSize: 9, fontWeight: '800' },
  headlineStat: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  quickActionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  pillBtn: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  pillBtnText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  warningCard: {
    backgroundColor: colors.amberBg,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  warningTitle: { color: colors.amber, fontSize: 11, fontWeight: '900', letterSpacing: 0.6 },
  warningText: { color: colors.text, fontSize: 12, lineHeight: 17 },
  section: { gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: '800', letterSpacing: 0.2 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  secondaryBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
})
