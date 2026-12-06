import type { WidgetSummaryItem } from '@/lib/api'
import type { SpreadAlertRule } from '@/lib/storage'

export interface TriggeredSpreadAlert {
  rule: SpreadAlertRule
  item: WidgetSummaryItem
  bestMintSymbol: string
  bestMintBps: number
}

/**
 * Evaluates armed spread alerts against live CoinGecko consensus summary rows.
 * Triggers when the #1 liquid Solana mint trades at or below the user's max bps threshold.
 */
export function evaluateTriggeredAlerts(
  alerts: SpreadAlertRule[],
  summaryItems: WidgetSummaryItem[],
): TriggeredSpreadAlert[] {
  if (alerts.length === 0 || summaryItems.length === 0) return []
  const byId = new Map(summaryItems.map((it) => [it.id, it]))
  const hits: TriggeredSpreadAlert[] = []

  for (const rule of alerts) {
    const item = byId.get(rule.rwaId)
    if (!item || item.bestMintBps === null || item.bestMintBps === undefined || !item.bestMintSymbol) {
      continue
    }
    if (item.bestMintBps <= rule.maxBpsPremium) {
      hits.push({
        rule,
        item,
        bestMintSymbol: item.bestMintSymbol,
        bestMintBps: item.bestMintBps,
      })
    }
  }
  return hits
}
