import { directionOf, isCategory } from '../domain'
import type { Category, SpendCategory } from '../domain'

const KEY = 'funfinance.lastSpendCategory'

/** Minimal storage handle so tests can inject a fake; the browser passes localStorage. */
type Store = Pick<Storage, 'getItem' | 'setItem'>

function defaultStore(): Store | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/**
 * Item 3: the category preselected on fast add. Always a spend id — income is never
 * preselected — so a fresh device or a stored income id falls back to Food.
 */
export function readLastSpendCategory(store: Store | null = defaultStore()): SpendCategory {
  try {
    const raw = store?.getItem(KEY)
    if (raw && isCategory(raw) && directionOf(raw) === 'out') return raw as SpendCategory
  } catch {
    // Unreadable store (e.g. a strict private window) → default.
  }
  return 'food'
}

/** Remember the category after a save. An income save never replaces the stored spend pick. */
export function rememberLastSpendCategory(category: Category, store: Store | null = defaultStore()): void {
  if (directionOf(category) !== 'out') return
  try {
    store?.setItem(KEY, category)
  } catch {
    // Unwritable store → nothing remembered; the sheet still works with the default.
  }
}
