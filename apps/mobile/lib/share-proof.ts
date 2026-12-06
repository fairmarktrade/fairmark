import { formatBps, formatUsd, type RankedSolanaMint, type RwaReconciliationResponse } from '@/lib/api'

export function buildShareProofText(params: {
  data: RwaReconciliationResponse
  activeMint?: RankedSolanaMint | null
  savingsPer100?: number | null
}): string {
  const { data, activeMint, savingsPer100 } = params
  const rec = data.reconciliation
  const mint = activeMint ?? rec.bestSolanaMint
  const lines = [
    `$${data.symbol} Global Consensus: ${formatUsd(rec.consensusMarkUsd, 2)} (${rec.healthyVenueCount} venues)`,
  ]
  if (mint) {
    lines.push(
      `Best Solana Mint: ${mint.symbol} (${mint.issuerName}) at ${formatUsd(mint.priceUsd, 2)} (${formatBps(mint.bpsVsConsensus)})`,
    )
  }
  if (savingsPer100 !== null && savingsPer100 !== undefined && savingsPer100 >= 0.05) {
    lines.push(`Est. Savings vs Worst Mint: ${formatUsd(savingsPer100, 2)} per $100`)
  }
  if (rec.trapVenueCount > 0) {
    lines.push(`Fake-OI Traps Excluded: ${rec.trapVenueCount}`)
  }
  lines.push('Checked on FairMark for @solanamobile Seeker · Data by @coingecko_api')
  lines.push('https://fairmark.chainsona.dev')
  return lines.join('\n')
}
