import * as WebBrowser from 'expo-web-browser'
import React, { useEffect } from 'react'
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { SeekerWalletAccount } from '@/components/seeker-wallet-provider'
import { TokenAvatar } from '@/components/token-avatar'
import { TradeReceipt } from '@/components/trade-receipt'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import {
  computeSavingsUsd,
  formatBps,
  formatUsd,
  type PreflightResult,
  type RankedSolanaMint,
  type SwapQuoteResponse,
} from '@/lib/api'

export interface SwapPreset {
  label: string
  notionalUsd: number
  payMint: string
  rawAmount: string
}

export type TxStage = 'idle' | 'signing' | 'confirming' | 'confirmed' | 'error'

interface TradeSheetProps {
  visible: boolean
  onClose: () => void
  symbol: string
  image?: string | null
  clusterLabel: string
  isDevnet: boolean
  onToggleCluster: () => void
  account?: SeekerWalletAccount
  activeMint: RankedSolanaMint | null
  bestMint: RankedSolanaMint | null
  worstMintBps: number | null
  presets: SwapPreset[]
  selectedPresetIdx: number
  slippageBps: number
  quoteLoading: boolean
  quoteData?: SwapQuoteResponse
  preflight?: PreflightResult | null
  txStage: TxStage
  txError: string | null
  lastTxSig: string | null
  onSwitchToBestMint: () => void
  onSelectPreset: (idx: number) => void
  onCycleSlippage: () => void
  onConnect: () => void
  onJupiterSwap: () => void
  onAttest: () => void
  onDevnetAirdrop: () => void
  getExplorerUrl: (path: string) => string
}

export function TradeSheet(props: TradeSheetProps) {
  const { activeMint, bestMint, presets, selectedPresetIdx, quoteData, txStage, isDevnet, clusterLabel } = props
  const { visible, onClose } = props
  useEffect(() => {
    if (!visible) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose()
      return true
    })
    return () => sub.remove()
  }, [visible, onClose])

  if (!visible) return null

  const preset = presets[selectedPresetIdx]
  const txBusy = txStage === 'signing' || txStage === 'confirming'
  const isOverpriced =
    Boolean(activeMint) && (activeMint!.verdict === 'THIN_DEPTH' || (activeMint!.bpsVsConsensus ?? 0) > 100)
  const canSwitchBest = Boolean(isOverpriced && bestMint && activeMint && bestMint.solanaMint !== activeMint.solanaMint)
  const savingsUsd = computeSavingsUsd(activeMint?.bpsVsConsensus, props.worstMintBps, preset.notionalUsd)
  const extraCostPer100 = computeSavingsUsd(bestMint?.bpsVsConsensus ?? 0, activeMint?.bpsVsConsensus, 100)

  return (
    <View style={[StyleSheet.absoluteFill, styles.backdrop]}>
      <Pressable style={styles.dismissArea} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={styles.header}>
          <TokenAvatar uri={props.image} symbol={activeMint?.symbol ?? props.symbol} size={36} />
          <View style={styles.headerTitleCol}>
            <Text style={styles.title}>
              {activeMint ? `${activeMint.symbol} · ${activeMint.issuerName}` : props.symbol}
            </Text>
            <Text style={[styles.subAddr, monoNum]}>
              {activeMint
                ? `${activeMint.solanaMint.slice(0, 8)}…${activeMint.solanaMint.slice(-6)}`
                : 'Memo Attestation'}
            </Text>
          </View>
          <Pressable onPress={props.onToggleCluster} style={styles.clusterPill}>
            <Text style={styles.clusterPillText}>{clusterLabel} ▾</Text>
          </Pressable>
          <Pressable onPress={props.onClose} accessibilityLabel="Close trade sheet" style={styles.closeBtn}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} bounces={false}>
          {isOverpriced && activeMint ? (
            <View style={styles.guardrail}>
              <Text style={styles.guardTitle}>OVERPRICED / THIN MINT GUARDRAIL</Text>
              <Text style={styles.guardBody}>
                {activeMint.issuerName} {activeMint.symbol} trades {formatBps(activeMint.bpsVsConsensus)} vs global
                consensus
                {extraCostPer100 && extraCostPer100 > 0
                  ? ` (~${formatUsd(extraCostPer100, 2)} extra cost per $100).`
                  : '.'}
              </Text>
              {canSwitchBest && bestMint ? (
                <Pressable onPress={props.onSwitchToBestMint} style={styles.switchBestBtn}>
                  <Text style={styles.switchBestText}>
                    Switch to #1 {bestMint.symbol} ({formatBps(bestMint.bpsVsConsensus)})
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {!isDevnet && activeMint ? (
            <>
              <View style={styles.presetRow}>
                {presets.map((p, idx) => (
                  <Pressable
                    key={p.label}
                    onPress={() => props.onSelectPreset(idx)}
                    style={[styles.presetPill, selectedPresetIdx === idx && styles.presetPillActive]}
                  >
                    <Text style={[styles.presetText, selectedPresetIdx === idx && styles.presetTextActive]}>
                      {p.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TradeReceipt
                activeMint={activeMint}
                payLabel={preset.label}
                notionalUsd={preset.notionalUsd}
                isOverpriced={isOverpriced}
                slippageBps={props.slippageBps}
                quoteLoading={props.quoteLoading}
                quoteData={quoteData}
                savingsUsd={savingsUsd}
                preflight={props.preflight}
                onCycleSlippage={props.onCycleSlippage}
              />
            </>
          ) : null}

          {txStage !== 'idle' ? (
            <View style={[styles.stageBox, txStage === 'error' && styles.stageError]}>
              <Text style={[styles.stageTitle, txStage === 'error' && { color: colors.crimson }]}>
                {txStage === 'signing'
                  ? 'Step 1/2 · Approve in Seeker Seed Vault...'
                  : txStage === 'confirming'
                    ? 'Step 2/2 · Confirming on Solana...'
                    : txStage === 'confirmed'
                      ? 'Confirmed on Solana'
                      : 'Transaction Not Completed'}
              </Text>
              {props.txError ? <Text style={styles.stageSub}>{props.txError}</Text> : null}
              {txStage === 'confirmed' && props.lastTxSig ? (
                <Pressable
                  onPress={() => WebBrowser.openBrowserAsync(props.getExplorerUrl(`tx/${props.lastTxSig}`))}
                  style={styles.explorerBtn}
                >
                  <Text style={[styles.explorerText, monoNum]}>{props.lastTxSig.slice(0, 16)}… View Explorer ↗</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {!props.account ? (
            <Pressable onPress={props.onConnect} style={styles.primaryPill}>
              <Text style={styles.primaryText}>Connect Seeker Wallet to Trade</Text>
            </Pressable>
          ) : (
            <View style={styles.actionStack}>
              {!isDevnet && activeMint ? (
                <Pressable
                  onPress={props.onJupiterSwap}
                  disabled={txBusy || !quoteData}
                  style={[
                    styles.primaryPill,
                    isOverpriced && styles.primaryPillRisk,
                    (txBusy || !quoteData) && { opacity: 0.45 },
                  ]}
                >
                  <Text style={styles.primaryText}>
                    {txBusy ? 'Waiting for Seed Vault...' : `Confirm ${preset.label} → ${activeMint.symbol}`}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={props.onAttest}
                disabled={txBusy}
                style={[isDevnet ? styles.primaryPill : styles.ghostPill, txBusy && { opacity: 0.45 }]}
              >
                <Text style={isDevnet ? styles.primaryText : styles.ghostText}>
                  {txBusy ? 'Confirming Proof...' : `Stamp Consensus Proof On-Chain (${clusterLabel})`}
                </Text>
              </Pressable>

              {isDevnet ? (
                <Pressable onPress={props.onDevnetAirdrop} disabled={txBusy} style={styles.ghostPill}>
                  <Text style={styles.ghostText}>Request 1 Devnet SOL Faucet</Text>
                </Pressable>
              ) : null}
            </View>
          )}
          <Text style={styles.disclaimer}>
            Data by Coingecko API · Mint rankings, savings & guardrails computed by FairMark.
          </Text>
        </ScrollView>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: colors.scrim, justifyContent: 'flex-end', zIndex: 50, elevation: 20 },
  dismissArea: { flex: 1 },
  sheet: {
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colors.hairlineStrong,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '86%',
    gap: 14,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.hairlineStrong,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitleCol: { flex: 1, gap: 2 },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 17 },
  subAddr: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 11 },
  clusterPill: {
    backgroundColor: colors.surfaceInteractive,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  clusterPillText: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: colors.textSecondary, fontFamily: fonts.sansBold, fontSize: 14 },
  body: { gap: 12 },
  guardrail: {
    backgroundColor: colors.crimsonBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.crimsonBorder,
    borderRadius: radii.md,
    padding: 13,
    gap: 8,
  },
  guardTitle: { color: colors.crimson, fontFamily: fonts.monoBold, fontSize: 10, letterSpacing: 0.5 },
  guardBody: { color: colors.text, fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },
  switchBestBtn: {
    backgroundColor: colors.emerald,
    borderRadius: radii.pill,
    paddingVertical: 10,
    alignItems: 'center',
  },
  switchBestText: { color: colors.emeraldInk, fontFamily: fonts.sansBold, fontSize: 12 },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    alignItems: 'center',
  },
  presetPillActive: { backgroundColor: colors.ctaBg, borderColor: colors.ctaBg },
  presetText: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 12 },
  presetTextActive: { color: colors.ctaInk, fontFamily: fonts.monoBold },
  stageBox: {
    backgroundColor: colors.emeraldBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.emeraldBorder,
    borderRadius: radii.md,
    padding: 12,
    gap: 6,
  },
  stageError: { backgroundColor: colors.crimsonBg, borderColor: colors.crimsonBorder },
  stageTitle: { color: colors.emerald, fontFamily: fonts.sansBold, fontSize: 13 },
  stageSub: { color: colors.text, fontFamily: fonts.sans, fontSize: 12, lineHeight: 16 },
  explorerBtn: { alignSelf: 'flex-start', paddingTop: 2 },
  explorerText: { color: colors.text, fontFamily: fonts.sansSemi, fontSize: 12, textDecorationLine: 'underline' },
  actionStack: { gap: 8, paddingTop: 2 },
  primaryPill: {
    backgroundColor: colors.ctaBg,
    borderRadius: radii.pill,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryPillRisk: { backgroundColor: colors.amber },
  primaryText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 15 },
  ghostPill: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ghostText: { color: colors.text, fontFamily: fonts.sansSemi, fontSize: 13 },
  disclaimer: { color: colors.textMuted, fontFamily: fonts.sans, fontSize: 10, textAlign: 'center', lineHeight: 14 },
})
