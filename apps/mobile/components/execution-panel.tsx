import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import * as WebBrowser from 'expo-web-browser'
import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { SeekerWalletAccount } from '@/components/seeker-wallet-provider'
import { colors, monoNum } from '@/constants/theme'
import type { RankedSolanaMint, SwapQuoteResponse } from '@/lib/api'

export interface SwapPreset {
  label: string
  payMint: string
  rawAmount: string
}

interface ExecutionPanelProps {
  clusterLabel: string
  isDevnet: boolean
  account?: SeekerWalletAccount
  symbol: string
  activeMint: RankedSolanaMint | null
  presets: SwapPreset[]
  selectedPresetIdx: number
  quoteLoading: boolean
  quoteData?: SwapQuoteResponse
  txBusy: boolean
  lastTxSig: string | null
  onConnect: () => void
  onSelectPreset: (idx: number) => void
  onJupiterSwap: () => void
  onAttest: () => void
  onDevnetAirdrop: () => void
  getExplorerUrl: (path: string) => string
}

export function ExecutionPanel(props: ExecutionPanelProps) {
  const {
    clusterLabel,
    isDevnet,
    account,
    symbol,
    activeMint,
    presets,
    selectedPresetIdx,
    quoteLoading,
    quoteData,
    txBusy,
    lastTxSig,
    onConnect,
    onSelectPreset,
    onJupiterSwap,
    onAttest,
    onDevnetAirdrop,
    getExplorerUrl,
  } = props
  const preset = presets[selectedPresetIdx]

  return (
    <View style={styles.execCard}>
      <Text style={styles.execTitle}>Execute via Seed Vault ({clusterLabel})</Text>

      {!account ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.muted}>
            Connect Seeker Seed Vault (or Fake Wallet) to swap into {activeMint?.symbol ?? symbol} or stamp consensus
            on-chain.
          </Text>
          <SeekerConnectButton onPress={onConnect} style={{ height: 56, width: '100%' }} />
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {!isDevnet && activeMint ? (
            <>
              <View style={styles.presetRow}>
                {presets.map((p, i) => (
                  <Pressable
                    key={p.label}
                    onPress={() => onSelectPreset(i)}
                    style={[styles.presetBtn, selectedPresetIdx === i && styles.presetBtnActive]}
                  >
                    <Text style={[styles.presetText, selectedPresetIdx === i && styles.presetTextActive]}>
                      {p.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.quoteSummary}>
                <Text style={styles.quoteLabel}>
                  Jupiter Route → {activeMint.symbol} ({activeMint.issuerName})
                </Text>
                {quoteLoading ? (
                  <Text style={styles.muted}>Fetching live Jupiter route...</Text>
                ) : quoteData ? (
                  <Text style={[styles.quoteVal, monoNum]}>
                    Via {quoteData.routeLabels.join(' → ') || 'Jupiter'} · Impact{' '}
                    {(Number(quoteData.priceImpactPct) * 100).toFixed(2)}%
                  </Text>
                ) : (
                  <Text style={styles.muted}>Direct Jupiter route unavailable for this mint right now.</Text>
                )}
              </View>

              <Pressable
                onPress={onJupiterSwap}
                disabled={txBusy || !quoteData}
                style={[styles.primaryBtn, (txBusy || !quoteData) && { opacity: 0.5 }]}
              >
                <Text style={styles.primaryBtnText}>
                  {txBusy ? 'Signing in Seed Vault...' : `Buy ${activeMint.symbol} (${preset.label})`}
                </Text>
              </Pressable>
            </>
          ) : null}

          <Pressable onPress={onAttest} disabled={txBusy} style={[styles.attestBtn, txBusy && { opacity: 0.5 }]}>
            <Text style={styles.attestBtnText}>
              {txBusy ? 'Confirming on Solana...' : `Stamp FairMark Proof On-Chain (${clusterLabel})`}
            </Text>
          </Pressable>

          {isDevnet ? (
            <Pressable onPress={onDevnetAirdrop} disabled={txBusy} style={styles.secondaryBtn}>
              <Text style={styles.secondaryText}>Need Devnet SOL? Request 1 SOL Faucet</Text>
            </Pressable>
          ) : null}

          {lastTxSig ? (
            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(getExplorerUrl(`tx/${lastTxSig}`))}
              style={styles.txReceipt}
            >
              <Text style={styles.txReceiptTitle}>Confirmed on Solana</Text>
              <Text style={[styles.txReceiptSig, monoNum]}>{lastTxSig.slice(0, 18)}… Tap to view Explorer ↗</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  execCard: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  execTitle: { color: colors.text, fontSize: 15, fontWeight: '900' },
  muted: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  presetBtnActive: { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder },
  presetText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  presetTextActive: { color: colors.emerald, fontWeight: '800' },
  quoteSummary: { backgroundColor: colors.surface, borderRadius: 10, padding: 10, gap: 3 },
  quoteLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  quoteVal: { color: colors.emerald, fontSize: 12, fontWeight: '800' },
  primaryBtn: {
    backgroundColor: colors.emerald,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#051B11', fontSize: 14, fontWeight: '900' },
  attestBtn: {
    backgroundColor: colors.cyanBg,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.45)',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  attestBtnText: { color: colors.cyan, fontSize: 13, fontWeight: '800' },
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
  txReceipt: {
    backgroundColor: colors.emeraldBg,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
    borderRadius: 10,
    padding: 10,
    gap: 2,
  },
  txReceiptTitle: { color: colors.emerald, fontSize: 12, fontWeight: '800' },
  txReceiptSig: { color: colors.text, fontSize: 11 },
})
