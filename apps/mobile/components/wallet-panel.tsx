import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import { SolanaCluster } from '@wallet-ui/react-native-kit'
import * as WebBrowser from 'expo-web-browser'
import React, { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { SeekerWalletAccount } from '@/components/seeker-wallet-provider'
import { TokenAvatar } from '@/components/token-avatar'
import { colors, fonts, monoNum, radii } from '@/constants/theme'
import { formatSignedUsd, formatTokenAmount, formatUsd, isUnknownHolding, type WalletRwasResponse } from '@/lib/api'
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

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.passCard}>
        <View style={styles.passHeader}>
          <View style={styles.passBrandRow}>
            <View style={[styles.dot, { backgroundColor: account ? colors.emerald : colors.amber }]} />
            <Text style={styles.passKicker}>SOLANA SEEKER PASS · {selectedNetwork.label.toUpperCase()}</Text>
          </View>
          {account ? (
            <Pressable
              onPress={() => setPrivacyMode((p) => !p)}
              accessibilityRole="button"
              accessibilityLabel="Toggle balance privacy mode"
              style={styles.privacyPill}
            >
              <Text style={styles.privacyText}>{privacyMode ? 'Show' : 'Hide'}</Text>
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

            <View style={styles.badgeRow}>
              <Text style={[styles.hwBadge, walletData?.identity?.hasSgt && styles.hwBadgeVerified]}>
                {walletData?.identity?.hasSgt ? 'SGT VERIFIED SEEKER' : 'MWA SELF-CUSTODY'}
              </Text>
              <Text style={[styles.hwBadge, monoNum]}>
                SKR {mask((walletData?.identity?.skrBalance ?? 0).toFixed(1))}
              </Text>
              <Pressable onPress={onDisconnect} style={styles.disconnectPill}>
                <Text style={styles.disconnectText}>Disconnect</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.connectWrap}>
            <Text style={styles.connectHeadline}>Hardware-Backed Execution</Text>
            <Text style={styles.mutedDesc}>
              Connect your Seeker Seed Vault or Solana mobile wallet for 1-tap verified RWA swaps and on-chain consensus
              proofs.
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
        <View style={styles.panel}>
          <Text style={styles.kicker}>PORTFOLIO BALANCES</Text>
          {walletLoading ? (
            <ActivityIndicator color={colors.emerald} />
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

      <View style={styles.panel}>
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

      <View style={styles.panel}>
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
              Mainnet routes live Jupiter swaps into verified RWA mints. Devnet runs zero-cost on-chain Memo
              attestations.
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
                placeholder="https://fairmark.maikers.com"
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
  scroll: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24, gap: 14 },
  flex: { flex: 1 },
  rightCol: { alignItems: 'flex-end' },
  passCard: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.lg,
    padding: 18,
    gap: 14,
  },
  passHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  passBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  passKicker: { color: colors.textSecondary, fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  privacyPill: {
    backgroundColor: colors.surfaceInteractive,
    borderRadius: radii.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  privacyText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  connectedWrap: { gap: 8 },
  identityTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.4 },
  addrSub: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 11 },
  totalBlock: { paddingTop: 6, gap: 2 },
  totalLabel: { color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 10, letterSpacing: 0.9 },
  totalValue: { color: colors.text, fontFamily: fonts.display, fontSize: 34, letterSpacing: -1.0 },
  totalPnl: { fontFamily: fonts.mono, fontSize: 12, marginTop: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
  hwBadge: {
    color: colors.textSecondary,
    backgroundColor: colors.surface,
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  hwBadgeVerified: { color: colors.emerald, backgroundColor: colors.emeraldBg },
  disconnectPill: {
    marginLeft: 'auto',
    backgroundColor: colors.surfaceInteractive,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  disconnectText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  connectWrap: { gap: 10 },
  connectHeadline: { color: colors.text, fontSize: 18, fontWeight: '800' },
  panel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    padding: 15,
    gap: 10,
  },
  kicker: { color: colors.textSecondary, fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  mutedDesc: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  holdingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  holdingSym: { color: colors.text, fontSize: 14, fontWeight: '800' },
  holdingName: { color: colors.textMuted, fontSize: 11 },
  holdingVal: { color: colors.text, fontSize: 14, fontWeight: '800' },
  holdingAmt: { color: colors.textMuted, fontSize: 11 },
  holdingPnl: { fontSize: 10, fontWeight: '800', marginTop: 1 },
  hiddenNote: { color: colors.textMuted, fontSize: 11, paddingTop: 4 },
  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  proofSig: { color: colors.cyan, fontSize: 11, marginTop: 2 },
  explorerArrow: { color: colors.textSecondary, fontSize: 15, fontWeight: '800' },
  accordionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  accordionSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  accordionCaret: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  advancedBody: { gap: 10, paddingTop: 4 },
  clusterRow: { flexDirection: 'row', gap: 8 },
  clusterBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
  },
  clusterBtnActive: { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder },
  clusterText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  clusterTextActive: { color: colors.emerald, fontWeight: '800' },
  apiRow: { flexDirection: 'row', gap: 8 },
  apiInput: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 9,
    color: colors.text,
    fontSize: 12,
  },
  saveBtn: {
    backgroundColor: colors.ctaBg,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  saveText: { color: colors.ctaInk, fontFamily: fonts.sansBold, fontSize: 12 },
})
