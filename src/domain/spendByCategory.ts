import { CATEGORIES, directionOf } from './categories'
import { roundCents } from './money'
import type { Category, Transaction } from './types'

/** One row of the item 9 "Where it went" list. */
export interface CategorySpendRow {
  category: Category
  label: string
  amountCents: number
  /** Share of the month's spend, nearest 1% (half away from zero). Rows need not sum to 100. */
  sharePercent: number
}

/**
 * Item 9: this month's spend by category, largest first. Ties keep the category list
 * order. Income is not listed. Empty spend month → no rows (the UI shows the empty copy).
 */
export function spendByCategory(txs: Transaction[]): CategorySpendRow[] {
  const totals = new Map<Category, number>()
  let monthSpend = 0
  for (const t of txs) {
    if (directionOf(t.category) !== 'out') continue
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amountCents)
    monthSpend += t.amountCents
  }
  if (monthSpend === 0) return []
  return CATEGORIES.filter((c) => totals.has(c.id))
    .map((c) => {
      const amountCents = totals.get(c.id) as number
      return { category: c.id, label: c.label, amountCents, sharePercent: roundCents((amountCents * 100) / monthSpend) }
    })
    .sort((a, b) => b.amountCents - a.amountCents)
}
