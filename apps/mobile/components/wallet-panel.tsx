import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import { SolanaCluster } from '@wallet-ui/react-native-kit'
import * as WebBrowser from 'expo-web-browser'
import React from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { CoinGeckoBadge } from '@/components/coingecko-badge'
import type { SeekerWalletAccount } from '@/components/seeker-wallet-provider'
import { colors, monoNum } from '@/constants/theme'
import { formatUsd, type WalletRwasResponse } from '@/lib/api'
import type { AttestationRecord, SpreadAlertRule } from '@/lib/storage'

interface WalletPanelProps {
  account?: SeekerWalletAccount
  shortAddr: string | null
  walletData?: WalletRwasResponse
  walletLoading: boolean
  walletConnectBusy: boolean
  networks: SolanaCluster[]
  selectedNetwork: SolanaCluster
  alerts: SpreadAlertRule[]
  attestations: AttestationRecord[]
  apiUrlInput: string
  coingeckoMode?: string
  onConnect: () => void
  onDisconnect: () => void
  onSelectNetwork: (net: SolanaCluster) => void
  onOpenRwa: (id: string) => void
  onRemoveAlert: (rwaId: string) => void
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
    alerts,
    attestations,
    apiUrlInput,
    coingeckoMode,
    onConnect,
    onDisconnect,
    onSelectNetwork,
    onOpenRwa,
    onRemoveAlert,
    onChangeApiUrl,
    onSaveApiUrl,
    getExplorerUrl,
  } = props

  return (
    <ScrollView contentContainerStyle={styles.walletScroll}>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Seeker Wallet & Hardware Identity</Text>
        {account ? (
          <View style={styles.connectedBox}>
            <Text style={styles.connectedPrimary}>{walletData?.identity?.skrDomain || shortAddr}</Text>
            <Text style={[styles.addrFull, monoNum]}>{account.address}</Text>
            <View style={styles.badgeRow}>
              <Text style={[styles.hwBadge, walletData?.identity?.hasSgt && styles.hwBadgeActive]}>
                {walletData?.identity?.hasSgt ? 'SGT VERIFIED SEEKER' : 'STANDARD MWA WALLET'}
              </Text>
              <Text style={styles.hwBadge}>SKR: {(walletData?.identity?.skrBalance ?? 0).toFixed(1)}</Text>
            </View>
            <Pressable onPress={onDisconnect} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Disconnect</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.connectArea}>
            <Text style={styles.mutedDesc}>
              Connect Seed Vault directly via Seeker Connect (or Fake Wallet on Devnet emulator).
            </Text>
            <SeekerConnectButton
              onPress={onConnect}
              enabled={!walletConnectBusy}
              style={{ height: 56, width: '100%' }}
            />
          </View>
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Solana Cluster</Text>
        <Text style={styles.mutedDesc}>
          Mainnet runs live Jupiter swaps into verified RWA mints. Devnet enables risk-free Consensus Attestation TXs
          for Fake Wallet judging.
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
      </View>

      {account ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Solana Wallet Holdings (CoinGecko Wallet API)</Text>
          {walletLoading ? (
            <ActivityIndicator color={colors.emerald} />
          ) : walletData?.available && walletData.balances.length > 0 ? (
            walletData.balances.slice(0, 8).map((b) => (
              <View key={b.tokenAddress} style={styles.holdingRow}>
                <View>
                  <Text style={styles.holdingSym}>{b.symbol}</Text>
                  <Text style={styles.holdingName}>{b.name}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.holdingVal, monoNum]}>{formatUsd(b.valueUsd, 2)}</Text>
                  <Text style={[styles.holdingAmt, monoNum]}>{b.balance.toFixed(4)}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.mutedDesc}>
              {walletData?.note || 'No Solana token balances returned for this address yet.'}
            </Text>
          )}
        </View>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Spread Alert Rules ({alerts.length})</Text>
        {alerts.length === 0 ? (
          <Text style={styles.mutedDesc}>
            Open any ticker and tap “Set Spread Alert” to watch for cheap Solana mints.
          </Text>
        ) : (
          alerts.map((al) => (
            <View key={al.rwaId} style={styles.alertRow}>
              <Pressable onPress={() => onOpenRwa(al.rwaId)} style={{ flex: 1 }}>
                <Text style={styles.holdingSym}>${al.symbol}</Text>
                <Text style={styles.mutedDesc}>Alert when mint ≤ {al.maxBpsPremium} bps vs global consensus</Text>
              </Pressable>
              <Pressable onPress={() => onRemoveAlert(al.rwaId)} style={styles.removeBtn}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>On-Chain FairMark Proofs ({attestations.length})</Text>
        {attestations.length === 0 ? (
          <Text style={styles.mutedDesc}>
            Stamp any ticker&apos;s live consensus mark on Solana from its detail screen.
          </Text>
        ) : (
          attestations.slice(0, 6).map((att) => (
            <Pressable
              key={att.signature}
              onPress={() => WebBrowser.openBrowserAsync(getExplorerUrl(`tx/${att.signature}`))}
              style={styles.attRow}
            >
              <Text style={styles.holdingSym}>
                {att.symbol} · {formatUsd(att.consensusMarkUsd, 2)} → {att.bestMintSymbol}
              </Text>
              <Text style={[styles.addrFull, monoNum]}>
                {att.signature.slice(0, 14)}… ({att.cluster}) ↗
              </Text>
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>FairMark Proxy Backend URL</Text>
        <Text style={styles.mutedDesc}>
          CoinGecko API keys stay exclusively on this proxy — zero keys ship inside the APK.
        </Text>
        <TextInput
          value={apiUrlInput}
          onChangeText={onChangeApiUrl}
          placeholder="http://127.0.0.1:8789"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Pressable onPress={onSaveApiUrl} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Save & Reconnect Proxy</Text>
        </Pressable>
      </View>

      <CoinGeckoBadge mode={coingeckoMode} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  walletScroll: { padding: 16, gap: 14, paddingBottom: 32 },
  panel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  panelTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  mutedDesc: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
  connectArea: { gap: 12 },
  connectedBox: { gap: 8 },
  connectedPrimary: { color: colors.emerald, fontSize: 18, fontWeight: '900' },
  addrFull: { color: colors.textMuted, fontSize: 11 },
  badgeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  hwBadge: {
    color: colors.textSecondary,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 10,
    fontWeight: '800',
    overflow: 'hidden',
  },
  hwBadgeActive: { color: colors.emerald, backgroundColor: colors.emeraldBg },
  clusterRow: { flexDirection: 'row', gap: 8 },
  clusterBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  clusterBtnActive: { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder },
  clusterText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  clusterTextActive: { color: colors.emerald, fontWeight: '800' },
  holdingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  holdingSym: { color: colors.text, fontSize: 13, fontWeight: '800' },
  holdingName: { color: colors.textMuted, fontSize: 11 },
  holdingVal: { color: colors.text, fontSize: 13, fontWeight: '800' },
  holdingAmt: { color: colors.textMuted, fontSize: 11 },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.crimsonBg,
  },
  removeText: { color: colors.crimson, fontSize: 11, fontWeight: '700' },
  attRow: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: 2,
  },
  searchInput: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 13,
  },
  primaryBtn: {
    backgroundColor: colors.emerald,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#051B11', fontSize: 13, fontWeight: '900' },
  secondaryBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
})
