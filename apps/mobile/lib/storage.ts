import AsyncStorage from '@react-native-async-storage/async-storage'

const KEYS = {
  API_URL: 'fairmark:api_url',
  PINNED: 'fairmark:pinned_rwas',
  ALERTS: 'fairmark:spread_alerts',
  ATTESTATIONS: 'fairmark:attestations',
}

export interface SpreadAlertRule {
  rwaId: string
  symbol: string
  maxBpsPremium: number
  minVolumeUsd: number
  createdAt: string
}

export interface AttestationRecord {
  rwaId: string
  symbol: string
  consensusMarkUsd: number
  bestMintSymbol: string
  signature: string
  cluster: string
  timestamp: string
}

export async function getStoredApiUrl(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEYS.API_URL)
  } catch {
    return null
  }
}

export async function setStoredApiUrl(url: string): Promise<void> {
  const clean = url.trim().replace(/\/$/, '')
  if (!clean) {
    await AsyncStorage.removeItem(KEYS.API_URL)
  } else {
    await AsyncStorage.setItem(KEYS.API_URL, clean)
  }
}

export async function getPinnedRwas(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.PINNED)
    return raw ? (JSON.parse(raw) as string[]) : ['nvidia', 'tesla', 'gold']
  } catch {
    return ['nvidia', 'tesla', 'gold']
  }
}

export async function togglePinnedRwa(rwaId: string): Promise<string[]> {
  const current = await getPinnedRwas()
  const exists = current.includes(rwaId)
  const next = exists ? current.filter((x) => x !== rwaId) : [rwaId, ...current].slice(0, 6)
  await AsyncStorage.setItem(KEYS.PINNED, JSON.stringify(next))
  return next
}

export async function getAlertRules(): Promise<SpreadAlertRule[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.ALERTS)
    return raw ? (JSON.parse(raw) as SpreadAlertRule[]) : []
  } catch {
    return []
  }
}

export async function saveAlertRule(rule: SpreadAlertRule): Promise<SpreadAlertRule[]> {
  const current = await getAlertRules()
  const next = [rule, ...current.filter((r) => r.rwaId !== rule.rwaId)]
  await AsyncStorage.setItem(KEYS.ALERTS, JSON.stringify(next))
  return next
}

export async function removeAlertRule(rwaId: string): Promise<SpreadAlertRule[]> {
  const current = await getAlertRules()
  const next = current.filter((r) => r.rwaId !== rwaId)
  await AsyncStorage.setItem(KEYS.ALERTS, JSON.stringify(next))
  return next
}

export async function getAttestations(): Promise<AttestationRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.ATTESTATIONS)
    return raw ? (JSON.parse(raw) as AttestationRecord[]) : []
  } catch {
    return []
  }
}

export async function saveAttestation(record: AttestationRecord): Promise<AttestationRecord[]> {
  const current = await getAttestations()
  const next = [record, ...current].slice(0, 20)
  await AsyncStorage.setItem(KEYS.ATTESTATIONS, JSON.stringify(next))
  return next
}
