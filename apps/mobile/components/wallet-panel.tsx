import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import { SolanaCluster } from '@wallet-ui/react-native-kit'
import * as WebBrowser from 'expo-web-browser'
import React, { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { SeekerWalletAccount } from '@/components/seeker-wallet-provider'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import {
  formatSignedUsd,
  formatSkrSummary,
  formatTokenAmount,
  formatUsd,
  isUnknownHolding,
  type WalletRwasResponse,
} from '@/lib/api'
import type { AttestationRecord } from '@/lib/storage'

interface WalletPanelProps {
  account?: SeekerWalletAccount
  shortAddr: string | null
  walletData?: WalletRwasResponse
  walletLoading: boolean
  walletConnectBusy: boolean
  networks: SolanaCluster[]
  selectedNetwork: SolanaCluster
  attestations: AttestationRecord[]
  apiUrlInput: string
  onConnect: () => void
  onDisconnect: () => void
  onSelectNetwork: (net: SolanaCluster) => void
  onChangeApiUrl: (url: string) => void
  onSaveApiUrl: () => void
  getExplorerUrl: (path: string) => string
}

export function WalletPanel(props: WalletPanelProps) {
  const {
    account,
    shortAddr,
    walletData,
    walletLoading,
    walletConnectBusy,
    networks,
    selectedNetwork,
    attestations,
    apiUrlInput,
    onConnect,
    onDisconnect,
    onSelectNetwork,
    onChangeApiUrl,
    onSaveApiUrl,
    getExplorerUrl,
  } = props

  const [privacyMode, setPrivacyMode] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)

  const mask = (formatted: string) => (privacyMode ? '••••••' : formatted)
  const rawBalances = walletData?.balances ?? []
  const visibleBalances = rawBalances.filter((b) => !isUnknownHolding(b))
  const hiddenCount = (walletData?.hiddenTokenCount ?? 0) + (rawBalances.length - visibleBalances.length)
  const skrSummary = formatSkrSummary(walletData?.identity)

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.passCard}>
        <View style={styles.passHeader}>
          <View style={styles.passBrandRow}>
            <View style={[styles.dot, { backgroundColor: account ? colors.emerald : colors.amber }]} />
            <Text style={styles.passKicker}>SEEKER PASS · {selectedNetwork.label.toUpperCase()}</Text>
          </View>
          {account ? (
            <Pressable
              onPress={() => setPrivacyMode((p) => !p)}
              accessibilityRole="button"
              accessibilityLabel="Toggle balance privacy mode"
              style={styles.ghostAction}
            >
              <Text style={styles.ghostActionText}>{privacyMode ? 'Show' : 'Hide'}</Text>
            </Pressable>
          ) : null}
        </View>

        {account ? (
          <View style={styles.connectedWrap}>
            <Text style={styles.identityTitle}>{walletData?.identity?.skrDomain || shortAddr}</Text>
            <Text style={[styles.addrSub, monoNum]} numberOfLines={1}>
              {account.address.slice(0, 12)}…{account.address.slice(-10)}
            </Text>

            <View style={styles.totalBlock}>
              <Text style={styles.totalLabel}>SOLANA HOLDINGS</Text>
              <Text style={[styles.totalValue, monoNum]}>
                {walletLoading ? 'Loading…' : mask(formatUsd(walletData?.totalValueUsd ?? 0, 2))}
              </Text>
              {!walletLoading && walletData?.totalUnrealizedPnlUsd != null ? (
                <Text
                  style={[
                    styles.totalPnl,
                    monoNum,
                    { color: walletData.totalUnrealizedPnlUsd >= 0 ? colors.emerald : colors.crimson },
                  ]}
                >
                  Unrealized PnL {mask(formatSignedUsd(walletData.totalUnrealizedPnlUsd, 2))}
                </Text>
              ) : null}
            </View>

            <View style={styles.metaBand}>
              <Text style={[styles.hwTag, walletData?.identity?.hasSgt && styles.hwTagVerified]}>
                {walletData?.identity?.hasSgt ? 'SGT VERIFIED SEEKER' : 'MWA SELF-CUSTODY'}
              </Text>
              <Text style={[styles.skrTag, skrSummary.hasStaked && styles.skrTagStaked, monoNum]}>
                SKR {mask(skrSummary.amountText)}
                {skrSummary.badge ? ` · ${skrSummary.badge}` : ''}
              </Text>
              <Pressable onPress={onDisconnect} style={styles.disconnectBtn}>
                <Text style={styles.disconnectText}>Disconnect</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.connectWrap}>
            <Text style={styles.connectHeadline}>Hardware-Backed Execution</Text>
            <Text style={styles.mutedDesc}>
              Connect Seeker Seed Vault for 1-tap verified RWA swaps and on-chain consensus proofs.
            </Text>
            <SeekerConnectButton
              onPress={onConnect}
              enabled={!walletConnectBusy}
              style={{ height: 56, width: '100%' }}
            />
          </View>
        )}
      </View>

      {account ? (
        <View style={styles.section}>
          <Text style={styles.kicker}>PORTFOLIO BALANCES</Text>
          {walletLoading ? (
            <ActivityIndicator color={colors.text} style={{ alignSelf: 'flex-start', paddingVertical: 12 }} />
          ) : walletData?.available && visibleBalances.length > 0 ? (
            <>
              {visibleBalances.slice(0, 8).map((b) => {
                const hasPnl = b.unrealizedPnlUsd !== null && b.unrealizedPnlUsd !== undefined
                const pnlText = hasPnl
                  ? `${formatSignedUsd(b.unrealizedPnlUsd, 2)}${
                      b.unrealizedPnlPct !== null && b.unrealizedPnlPct !== undefined
                        ? ` (${b.unrealizedPnlPct >= 0 ? '+' : ''}${b.unrealizedPnlPct.toFixed(1)}%)`
                        : ''
                    }`
                  : null
                return (
                  <View key={b.tokenAddress} style={styles.holdingRow}>
                    <TokenAvatar uri={b.imageUrl} symbol={b.symbol} size={34} />
                    <View style={styles.flex}>
                      <Text style={styles.holdingSym}>{b.symbol}</Text>
                      <Text style={styles.holdingName} numberOfLines={1}>
                        {b.name}
                      </Text>
                    </View>
                    <View style={styles.rightCol}>
                      <Text style={[styles.holdingVal, monoNum]}>{mask(formatUsd(b.valueUsd, 2))}</Text>
                      <Text style={[styles.holdingAmt, monoNum]}>{mask(formatTokenAmount(b.balance))}</Text>
                      {pnlText ? (
                        <Text
                          style={[
                            styles.holdingPnl,
                            monoNum,
                            { color: (b.unrealizedPnlUsd ?? 0) >= 0 ? colors.emerald : colors.crimson },
                          ]}
                        >
                          {mask(pnlText)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                )
              })}
              {hiddenCount > 0 ? (
                <Text style={styles.hiddenNote}>
                  {hiddenCount} {hiddenCount === 1 ? 'unverified or NFT item' : 'unverified or NFT items'} hidden
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.mutedDesc}>
              {walletData?.note ||
                (hiddenCount > 0
                  ? `No verified Solana token balances (${hiddenCount} unverified or NFT hidden).`
                  : 'No Solana token holdings indexed for this wallet yet.')}
            </Text>
          )}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.kicker}>ON-CHAIN CONSENSUS PROOFS ({attestations.length})</Text>
        {attestations.length === 0 ? (
          <Text style={styles.mutedDesc}>
            Stamp any asset reconciliation via Solana Memo to keep a verifiable pre-trade audit trail.
          </Text>
        ) : (
          attestations.slice(0, 8).map((at) => (
            <Pressable
              key={at.signature}
              onPress={() => WebBrowser.openBrowserAsync(getExplorerUrl(`tx/${at.signature}`))}
              style={styles.proofRow}
            >
              <View style={styles.flex}>
                <Text style={styles.holdingSym}>
                  ${at.symbol} · {formatUsd(at.consensusMarkUsd, 2)} → {at.bestMintSymbol}
                </Text>
                <Text style={[styles.proofSig, monoNum]}>
                  {at.cluster} · {at.signature.slice(0, 14)}…
                </Text>
              </View>
              <Text style={styles.explorerArrow}>↗</Text>
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Pressable
          onPress={() => setAdvancedOpen((p) => !p)}
          accessibilityRole="button"
          accessibilityLabel="Toggle network and advanced settings"
          style={styles.accordionHead}
        >
          <View>
            <Text style={styles.kicker}>NETWORK & ADVANCED</Text>
            <Text style={styles.accordionSub}>Cluster: {selectedNetwork.label} · Custom Proxy</Text>
          </View>
          <Text style={styles.accordionCaret}>{advancedOpen ? 'Hide ▴' : 'Open ▾'}</Text>
        </Pressable>

        {advancedOpen ? (
          <View style={styles.advancedBody}>
            <Text style={styles.mutedDesc}>
              Mainnet routes live Jupiter swaps into verified RWA mints. Devnet runs zero-cost Memo attestations.
            </Text>
            <View style={styles.clusterRow}>
              {networks.map((net) => {
                const active = net.id === selectedNetwork.id
                return (
                  <Pressable
                    key={net.id}
                    onPress={() => onSelectNetwork(net)}
                    style={[styles.clusterBtn, active && styles.clusterBtnActive]}
                  >
                    <Text style={[styles.clusterText, active && styles.clusterTextActive]}>{net.label}</Text>
                  </Pressable>
                )
              })}
            </View>

            <View style={styles.apiRow}>
              <TextInput
                value={apiUrlInput}
                onChangeText={onChangeApiUrl}
                style={styles.apiInput}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="https://fairmark.chainsona.dev"
                placeholderTextColor={colors.textMuted}
              />
              <Pressable onPress={onSaveApiUrl} style={styles.saveBtn}>
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28, gap: 22 },
  flex: { flex: 1 },
  rightCol: { alignItems: 'flex-end' },
  passCard: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.lg,
    padding: 20,
    gap: 14,
  },
  passHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  passBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  passKicker: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.7 },
  ghostAction: { paddingHorizontal: 8, paddingVertical: 4 },
  ghostActionText: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 12 },
  connectedWrap: { gap: 8 },
  identityTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.4 },
  addrSub: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 11 },
  totalBlock: { paddingTop: 6, gap: 2 },
  totalLabel: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 10, letterSpacing: 1.0 },
  totalValue: { color: colors.text, fontFamily: fonts.display, fontSize: 38, letterSpacing: -1.2 },
  totalPnl: { fontFamily: fonts.mono, fontSize: 12, marginTop: 2 },
  metaBand: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 12,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  hwTag: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.4 },
  hwTagVerified: { color: colors.emerald, fontFamily: fonts.monoBold },
  skrTag: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 11 },
  skrTagStaked: { color: colors.text, fontFamily: fonts.monoBold },
  disconnectBtn: { marginLeft: 'auto', paddingVertical: 4 },
  disconnectText: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 12 },
  connectWrap: { gap: 12 },
  connectHeadline: { color: colors.text, fontFamily: fonts.display, fontSize: 20 },
  section: { gap: 10 },
  kicker: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 11, letterSpacing: 0.9 },
  mutedDesc: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 13, lineHeight: 19 },
  holdingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  holdingSym: { color: colors.text, fontFamily: fonts.display, fontSize: 15 },
  holdingName: { color: colors.textSecondary, fontFamily: fonts.sans, fontSize: 12 },
  holdingVal: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 15 },
  holdingAmt: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 11 },
  holdingPnl: { fontFamily: fonts.mono, fontSize: 10, marginTop: 2 },
  hiddenNote: { color: colors.textMuted, fontFamily: fonts.sans, fontSize: 11, paddingTop: 2 },
  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  proofSig: { color: colors.cyan, fontFamily: fonts.mono, fontSize: 11, marginTop: 2 },
  explorerArrow: { color: colors.textSecondary, fontSize: 15 },
  accordionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  accordionSub: { color: colors.textMuted, fontFamily: fonts.sans, fontSize: 12, marginTop: 3 },
  accordionCaret: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 12 },
  advancedBody: { gap: 12, paddingTop: 4 },
  clusterRow: { flexDirection: 'row', gap: 8 },
  clusterBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  clusterBtnActive: { backgroundColor: colors.ctaBg, borderColor: colors.ctaBg },
  clusterText: { color: colors.textSecondary, fontFamily: fonts.sansSemi, fontSize: 12 },
  clusterTextActive: { color: colors.ctaInk, fontFamily: fonts.sansBold },
  apiRow: { flexDirection: 'row', gap: 8 },
  apiInput: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontFamily: fonts.mono,
    fontSize: 12,
  },
  saveBtn: {
    backgroundColor: colors.ctaBg,
    borderRadius: radii.pill,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  saveText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 12 },
})
