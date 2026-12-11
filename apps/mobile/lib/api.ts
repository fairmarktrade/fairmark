import { DEFAULT_API_BASE_URL } from '@/constants/app-config'
import { getStoredApiUrl } from '@/lib/storage'

export interface MarketSessionStatus {
  phase: 'US_REGULAR' | 'EXTENDED_23_5' | 'DAILY_PAUSE' | 'WEEKEND_GAP'
  label: string
  detail: string
  tradFiOpen: boolean
  solanaAlwaysOpen: true
  etTimeLabel: string
  nextTransitionIso?: string
  nextTransitionLabel?: string
}

export interface RwaMarketRow {
  id: string
  symbol: string
  name: string
  assetType: string
  image: string | null
  priceUsd: number | null
  marketCapUsd: number | null
  volume24hUsd: number | null
  change24hPct: number | null
  lastUpdated: string | null
}

export interface MarketsResponse {
  session: MarketSessionStatus
  coingeckoMode: string
  count: number
  markets: RwaMarketRow[]
  attribution: string
  computedDisclaimer?: string
}

export interface NormalizedVenue {
  market: string
  exchangeId: string
  symbol: string
  price: number
  index: number | null
  recomputedBasisBps: number | null
  openInterestUsd: number
  volume24hUsd: number
  deviationBps: number
  stale: boolean
  fakeLiquidityTrap: boolean
  trapReason: string | null
}

export interface SolanaTokenSecurity {
  gtScore: number | null
  mintAuthorityActive: boolean | null
  freezeAuthorityActive: boolean | null
  holdersCount: number | null
  top10HolderPct: number | null
  imageUrl: string | null
}

export interface RankedSolanaMint {
  tokenId: string
  symbol: string
  name: string
  issuerId: string
  issuerName: string
  solanaMint: string
  chainCount: number
  priceUsd: number | null
  bpsVsConsensus: number | null
  estimatedSlippageBps: number | null
  netEdgeBps: number | null
  liquidityUsd: number | null
  volume24hUsd: number | null
  topPoolDex: string | null
  topPoolName: string | null
  symbolCollision: boolean
  verdict: 'BEST_MINT' | 'LIQUID' | 'THIN_DEPTH' | 'UNPRICED' | 'COLLISION_RISK'
  verdictLabel: string
  priceSource: string
  security?: SolanaTokenSecurity | null
}

export type PreflightDecision = 'ALLOW' | 'WARN' | 'BLOCK'

export interface PreflightQuote {
  symbol: string
  solanaMint: string
  issuerName: string
  priceUsd: number
  bpsVsConsensus: number | null
  slippageBps: number | null
  netEdgeBps: number | null
  liquidityUsd: number | null
  impactPctOfLiquidity: number | null
  decision: PreflightDecision
  reasons: string[]
}

export interface PreflightResult {
  sizeUsd: number
  decision: PreflightDecision
  recommended: PreflightQuote | null
  alternatives: PreflightQuote[]
  consensusMarkUsd: number
  summary: string
}

export interface RwaReconciliationResponse {
  id: string
  symbol: string
  name: string
  assetType: string
  image: string | null
  session: MarketSessionStatus
  coingeckoMode: string
  tokenizedSummary: {
    currentPriceUsd: number | null
    marketCapUsd: number | null
    volume24hUsd: number | null
    change24hPct: number | null
    lastUpdated: string | null
  }
  reconciliation: {
    consensusMarkUsd: number
    consensusMethod: string
    dispersionPct: number
    minHealthyVenueUsd: number | null
    maxHealthyVenueUsd: number | null
    healthyVenueCount: number
    totalVenueCount: number
    trapVenueCount: number
    venues: NormalizedVenue[]
    trapVenues: NormalizedVenue[]
    solanaMints: RankedSolanaMint[]
    bestSolanaMint: RankedSolanaMint | null
    totalIssuerTokenCount: number
    solanaMintCount: number
    symbolCollisions: Array<{ symbol: string; count: number; issuers: string[] }>
    headlineStat: string
  }
  sparkline: Array<{ ts: number; price: number }>
  methodologyNote: string
  attribution: string
  computedDisclaimer?: string
  preflight?: PreflightResult
}

export interface ResolvedTextResponse {
  rawInput: string
  extractedTicker: string | null
  extractedMint: string | null
  matchedRwa: { id: string; symbol: string; name: string; asset_type: string } | null
  candidates: Array<{ id: string; symbol: string; name: string; asset_type: string }>
}

export interface SeekerIdentityResponse {
  address: string
  skrDomain: string | null
  hasSgt: boolean
  skrBalance: number
  skrLiquidBalance?: number
  skrStakedBalance?: number
  skrUnstakingBalance?: number
}

export interface WalletRwasResponse {
  wallet: string
  identity: SeekerIdentityResponse
  coingeckoMode: string
  available: boolean
  balances: {
    tokenAddress: string
    symbol: string
    name: string
    network: string
    balance: number
    priceUsd: number | null
    valueUsd: number | null
    imageUrl?: string | null
    realizedPnlUsd?: number | null
    unrealizedPnlUsd?: number | null
    unrealizedPnlPct?: number | null
  }[]
  totalValueUsd: number
  hiddenTokenCount?: number
  totalRealizedPnlUsd?: number | null
  totalUnrealizedPnlUsd?: number | null
  note?: string
  attribution: string
  computedDisclaimer?: string
}

export interface SwapQuoteResponse {
  inputMint: string
  outputMint: string
  inAmount: string
  outAmount: string
  priceImpactPct: string
  slippageBps: number
  routeLabels: string[]
  rawQuote: Record<string, unknown>
}

export interface WidgetSummaryItem {
  id: string
  symbol: string
  name: string
  image?: string | null
  consensusMarkUsd: number
  dispersionPct: number
  venueCount: number
  change24hPct?: number | null
  volume24hUsd?: number | null
  minHealthyVenueUsd?: number | null
  maxHealthyVenueUsd?: number | null
  bestMintSymbol: string | null
  bestMintIssuer: string | null
  bestMintBps: number | null
  bestMintPriceUsd?: number | null
  bestMintAddress: string | null
  worstMintSymbol?: string | null
  worstMintBps?: number | null
  savingsPer100Usd?: number | null
  sparkline?: Array<{ ts: number; price: number }>
}

export interface WidgetSummaryResponse {
  session: MarketSessionStatus
  updatedAt: string
  items: WidgetSummaryItem[]
  attribution: string
}

export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const SOL_MINT = 'So11111111111111111111111111111111111111112'

async function resolveBaseUrl(): Promise<string> {
  const custom = await getStoredApiUrl()
  return (custom || DEFAULT_API_BASE_URL).replace(/\/$/, '')
}

async function apiGet<T>(path: string): Promise<T> {
  const base = await resolveBaseUrl()
  const res = await fetch(`${base}${path}`, {
    headers: { accept: 'application/json' },
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`API ${res.status}: ${body.slice(0, 140)}`)
  }
  return (await res.json()) as T
}

export async function fetchMarkets(q = '', type = 'all'): Promise<MarketsResponse> {
  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  if (type !== 'all') params.set('type', type)
  const qs = params.toString()
  return apiGet<MarketsResponse>(`/api/markets${qs ? `?${qs}` : ''}`)
}

export async function fetchRwaDetail(id: string, sizeUsd?: number): Promise<RwaReconciliationResponse> {
  const qs = sizeUsd && sizeUsd > 0 ? `?size=${Math.round(sizeUsd)}` : ''
  return apiGet<RwaReconciliationResponse>(`/api/rwa/${encodeURIComponent(id)}${qs}`)
}

export async function resolveSharedText(text: string): Promise<ResolvedTextResponse> {
  return apiGet<ResolvedTextResponse>(`/api/resolve?text=${encodeURIComponent(text)}`)
}

export async function fetchWalletRwas(wallet: string): Promise<WalletRwasResponse> {
  return apiGet<WalletRwasResponse>(`/api/wallet/${encodeURIComponent(wallet)}/rwas`)
}

export async function fetchWidgetSummary(ids?: string[]): Promise<WidgetSummaryResponse> {
  const qs = ids && ids.length > 0 ? `?ids=${encodeURIComponent(ids.join(','))}` : ''
  return apiGet<WidgetSummaryResponse>(`/api/widget/summary${qs}`)
}

export async function fetchSwapQuote(params: {
  inputMint: string
  outputMint: string
  amount: string
  slippageBps?: number
}): Promise<SwapQuoteResponse> {
  const qs = new URLSearchParams({
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    amount: params.amount,
    slippageBps: String(params.slippageBps ?? 100),
  })
  return apiGet<SwapQuoteResponse>(`/api/swap/quote?${qs.toString()}`)
}

export async function buildSwapTransaction(params: {
  userPublicKey: string
  quoteResponse: Record<string, unknown>
}): Promise<{ swapTransaction: string; lastValidBlockHeight: number }> {
  const base = await resolveBaseUrl()
  const res = await fetch(`${base}/api/swap/build`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(params),
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Swap build ${res.status}: ${body.slice(0, 140)}`)
  }
  return (await res.json()) as { swapTransaction: string; lastValidBlockHeight: number }
}

export function formatUsd(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (Math.abs(n) >= 1e3 && digits === 0) return `$${(n / 1e3).toFixed(1)}K`
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

export function formatTokenAmount(balance: number): string {
  if (!Number.isFinite(balance) || balance === 0) return '0'
  const abs = Math.abs(balance)
  if (abs >= 1e6) return `${(balance / 1e6).toFixed(2)}M`
  if (abs >= 1e3) return balance.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (abs >= 1) return balance.toLocaleString('en-US', { maximumFractionDigits: 4 })
  return balance.toFixed(abs < 0.001 ? 6 : 4).replace(/\.?0+$/, '')
}

export function formatSkrSummary(identity?: SeekerIdentityResponse | null): {
  amountText: string
  badge: string | null
  hasStaked: boolean
} {
  const total = identity?.skrBalance ?? 0
  const staked = identity?.skrStakedBalance ?? 0
  const unstaking = identity?.skrUnstakingBalance ?? 0
  const amountText = formatTokenAmount(total)
  const badge =
    staked > 0 && unstaking > 0 ? 'STAKED + COOLDOWN' : staked > 0 ? 'STAKED' : unstaking > 0 ? 'UNSTAKING' : null
  return { amountText, badge, hasStaked: staked > 0 || unstaking > 0 }
}

const UNKNOWN_HOLDING_SYMBOLS = new Set(['', '?', 'UNKNOWN', 'NULL', 'UNDEFINED', 'N/A'])

export function isUnknownHolding(b: {
  symbol?: string | null
  priceUsd?: number | null
  valueUsd?: number | null
}): boolean {
  const sym = (b.symbol ?? '').trim().toUpperCase()
  const badSym = UNKNOWN_HOLDING_SYMBOLS.has(sym) || !/[A-Z0-9]/.test(sym)
  return badSym || (b.priceUsd == null && b.valueUsd == null && sym !== 'SOL' && sym !== 'SKR')
}

export function formatCountdown(targetIso?: string | null, nowMs = Date.now()): string | null {
  if (!targetIso) return null
  const targetMs = Date.parse(targetIso)
  if (!Number.isFinite(targetMs)) return null
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000))
  const hours = Math.floor(diffSec / 3600)
  const mins = Math.floor((diffSec % 3600) / 60)
  const secs = diffSec % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatSignedUsd(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  const sign = n > 0 ? '+' : n < 0 ? '-' : ''
  return `${sign}${formatUsd(Math.abs(n), digits)}`
}

export function formatSecuritySummary(sec?: SolanaTokenSecurity | null): string | null {
  if (!sec) return null
  const parts: string[] = []
  if (sec.gtScore !== null) parts.push(`GT ${Math.round(sec.gtScore)}`)
  if (sec.freezeAuthorityActive === true) parts.push('Freeze auth')
  else if (sec.freezeAuthorityActive === false) parts.push('No freeze')
  if (sec.mintAuthorityActive === true) parts.push('Mint auth')
  else if (sec.mintAuthorityActive === false) parts.push('Mint revoked')
  return parts.length > 0 ? parts.join(' · ') : null
}

export interface PreflightDisplay {
  decision: PreflightDecision
  tone: 'ok' | 'warn' | 'block'
  sizeLabel: string
  reason: string
}

/** Maps a preflight verdict to display strings and a guardrail tone. */
export function describePreflight(preflight?: PreflightResult | null): PreflightDisplay | null {
  if (!preflight) return null
  const tone = preflight.decision === 'ALLOW' ? 'ok' : preflight.decision === 'WARN' ? 'warn' : 'block'
  return {
    decision: preflight.decision,
    tone,
    sizeLabel: formatUsd(preflight.sizeUsd, 0),
    reason: preflight.recommended?.reasons?.[0] ?? 'No Solana mint carries a live quote',
  }
}

export function formatBps(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) return '—'
  const sign = bps > 0 ? '+' : ''
  return `${sign}${bps.toFixed(1)} bps`
}

export function computeSavingsUsd(
  selectedBps: number | null | undefined,
  comparisonBps: number | null | undefined,
  notionalUsd: number,
): number | null {
  if (
    selectedBps === null ||
    selectedBps === undefined ||
    comparisonBps === null ||
    comparisonBps === undefined ||
    !Number.isFinite(selectedBps) ||
    !Number.isFinite(comparisonBps) ||
    notionalUsd <= 0
  ) {
    return null
  }
  const savedBps = comparisonBps - selectedBps
  return (savedBps / 10_000) * notionalUsd
}
