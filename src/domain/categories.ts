import type { Category, Direction } from './types'

/** Single source for category ids, labels, order and direction. */
export const CATEGORIES: readonly { id: Category; label: string; direction: Direction }[] = [
  { id: 'pay', label: 'Pay', direction: 'in' },
  { id: 'sideGig', label: 'Side gig', direction: 'in' },
  { id: 'gift', label: 'Gift', direction: 'in' },
  { id: 'otherIn', label: 'Other in', direction: 'in' },
  { id: 'food', label: 'Food', direction: 'out' },
  { id: 'groceries', label: 'Groceries', direction: 'out' },
  { id: 'transport', label: 'Transport', direction: 'out' },
  { id: 'homeBills', label: 'Home & bills', direction: 'out' },
  { id: 'shopping', label: 'Shopping', direction: 'out' },
  { id: 'fun', label: 'Fun', direction: 'out' },
  { id: 'otherOut', label: 'Other out', direction: 'out' },
] as const

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]))

export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && BY_ID.has(value as Category)
}

export function directionOf(category: Category): Direction {
  const found = BY_ID.get(category)
  if (!found) throw new Error(`Unknown category: ${String(category)}`)
  return found.direction
}

export function labelOf(category: Category): string {
  return BY_ID.get(category)?.label ?? String(category)
}
