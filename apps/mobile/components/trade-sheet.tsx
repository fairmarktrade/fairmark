import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import * as WebBrowser from 'expo-web-browser'
import React from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { SeekerWalletAccount } from '@/components/seeker-wallet-provider'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, monoNum, radii } from '@/constants/theme'
import {
  computeSavingsUsd,
  formatBps,
  formatSecuritySummary,
  formatUsd,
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
  const preset = presets[selectedPresetIdx]
  const txBusy = txStage === 'signing' || txStage === 'confirming'
  const isOverpriced =
    Boolean(activeMint) && (activeMint!.verdict === 'THIN_DEPTH' || (activeMint!.bpsVsConsensus ?? 0) > 100)
  const canSwitchBest = Boolean(isOverpriced && bestMint && activeMint && bestMint.solanaMint !== activeMint.solanaMint)
  const savingsUsd = computeSavingsUsd(activeMint?.bpsVsConsensus, props.worstMintBps, preset.notionalUsd)
  const extraCostPer100 = computeSavingsUsd(bestMint?.bpsVsConsensus ?? 0, activeMint?.bpsVsConsensus, 100)
  const impactPct = quoteData ? Number(quoteData.priceImpactPct) * 100 : null
  const securitySummary = formatSecuritySummary(activeMint?.security)

  return (
    <Modal visible={props.visible} transparent animationType="slide" onRequestClose={props.onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={props.onClose} />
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

                <View style={styles.receiptBox}>
                  <View style={styles.line}>
                    <Text style={styles.lineKey}>Jupiter Route</Text>
                    <Text style={[styles.lineVal, monoNum]} numberOfLines={1}>
                      {props.quoteLoading
                        ? 'Fetching quote...'
                        : quoteData
                          ? quoteData.routeLabels.join(' → ') || 'Jupiter Direct'
                          : 'Unavailable'}
                    </Text>
                  </View>
                  <View style={styles.line}>
                    <Text style={styles.lineKey}>Consensus Delta</Text>
                    <Text style={[styles.lineVal, monoNum, { color: isOverpriced ? colors.crimson : colors.emerald }]}>
                      {formatBps(activeMint.bpsVsConsensus)}
                    </Text>
                  </View>
                  <View style={styles.line}>
                    <Text style={styles.lineKey}>Price Impact</Text>
                    <Text
                      style={[
                        styles.lineVal,
                        monoNum,
                        {
                          color:
                            impactPct !== null && impactPct > 2
                              ? colors.crimson
                              : impactPct !== null && impactPct > 1
                                ? colors.amber
                                : colors.text,
                        },
                      ]}
                    >
                      {impactPct !== null ? `${impactPct.toFixed(2)}%` : '—'}
                    </Text>
                  </View>
                  <Pressable onPress={props.onCycleSlippage} style={styles.line}>
                    <Text style={styles.lineKey}>Slippage Guard (tap)</Text>
                    <Text style={[styles.lineVal, monoNum, { color: colors.cyan }]}>
                      Auto {(props.slippageBps / 100).toFixed(1)}%
                    </Text>
                  </Pressable>
                  {securitySummary ? (
                    <View style={styles.line}>
                      <Text style={styles.lineKey}>Token Safety</Text>
                      <Text
                        style={[
                          styles.lineVal,
                          monoNum,
                          { color: activeMint.security?.freezeAuthorityActive ? colors.amber : colors.emerald },
                        ]}
                      >
                        {securitySummary}
                      </Text>
                    </View>
                  ) : null}
                  {savingsUsd !== null && savingsUsd >= 0.05 ? (
                    <View style={[styles.line, styles.savingsLine]}>
                      <Text style={styles.savingsKey}>Est. Savings vs Worst Mint</Text>
                      <Text style={[styles.savingsVal, monoNum]}>+{formatUsd(savingsUsd, 2)}</Text>
                    </View>
                  ) : null}
                </View>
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
              <SeekerConnectButton onPress={props.onConnect} style={{ height: 56, width: '100%' }} />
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
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' },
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
  title: { color: colors.text, fontSize: 16, fontWeight: '800' },
  subAddr: { color: colors.textMuted, fontSize: 11 },
  clusterPill: {
    backgroundColor: colors.surfaceInteractive,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  clusterPillText: { color: colors.textSecondary, fontSize: 11, fontWeight: '800' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: colors.textSecondary, fontSize: 14, fontWeight: '700' },
  body: { gap: 12 },
  guardrail: {
    backgroundColor: colors.crimsonBg,
    borderWidth: 1,
    borderColor: colors.crimsonBorder,
    borderRadius: radii.md,
    padding: 13,
    gap: 8,
  },
  guardTitle: { color: colors.crimson, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  guardBody: { color: colors.text, fontSize: 12, lineHeight: 17 },
  switchBestBtn: {
    backgroundColor: colors.emerald,
    borderRadius: radii.pill,
    paddingVertical: 9,
    alignItems: 'center',
  },
  switchBestText: { color: colors.emeraldInk, fontSize: 12, fontWeight: '900' },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
  },
  presetPillActive: { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder },
  presetText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  presetTextActive: { color: colors.emerald, fontWeight: '800' },
  receiptBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 14,
    gap: 9,
  },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  lineKey: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  lineVal: { color: colors.text, fontSize: 12, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
  savingsLine: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 9,
    marginTop: 2,
  },
  savingsKey: { color: colors.emerald, fontSize: 12, fontWeight: '800' },
  savingsVal: { color: colors.emerald, fontSize: 13, fontWeight: '900' },
  stageBox: {
    backgroundColor: colors.emeraldBg,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
    borderRadius: radii.md,
    padding: 12,
    gap: 6,
  },
  stageError: { backgroundColor: colors.crimsonBg, borderColor: colors.crimsonBorder },
  stageTitle: { color: colors.emerald, fontSize: 13, fontWeight: '800' },
  stageSub: { color: colors.text, fontSize: 12, lineHeight: 16 },
  explorerBtn: { alignSelf: 'flex-start', paddingTop: 2 },
  explorerText: { color: colors.text, fontSize: 12, fontWeight: '700', textDecorationLine: 'underline' },
  actionStack: { gap: 8, paddingTop: 2 },
  primaryPill: {
    backgroundColor: colors.emerald,
    borderRadius: radii.pill,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryPillRisk: { backgroundColor: colors.amber },
  primaryText: { color: colors.emeraldInk, fontSize: 15, fontWeight: '900' },
  ghostPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ghostText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  disclaimer: { color: colors.textMuted, fontSize: 10, textAlign: 'center', lineHeight: 14 },
})
