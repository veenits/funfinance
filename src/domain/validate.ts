import { isCategory } from './categories'
import { isValidIsoDate } from './dates'
import { parseAmountCents } from './money'
import type { Category, IsoDate } from './types'

export const MAX_AMOUNT_CENTS = 99_999_999

export interface TransactionInput {
  amount: string
  category: string
  date: string
}

export type ValidationResult =
  | { ok: true; value: { amountCents: number; category: Category; date: IsoDate } }
  | { ok: false; field: 'amount' | 'category' | 'date'; message: string }

/** Run on add AND edit, before any write. `today` is passed in, never read from the clock here. */
export function validateTransaction(input: TransactionInput, today: IsoDate): ValidationResult {
  const cents = parseAmountCents(input.amount)
  if (cents === null) return { ok: false, field: 'amount', message: 'Enter an amount above $0, like 12.40.' }
  if (cents > MAX_AMOUNT_CENTS) return { ok: false, field: 'amount', message: 'Amounts go up to $999,999.99.' }
  if (!isCategory(input.category)) return { ok: false, field: 'category', message: 'Pick a category.' }
  if (!isValidIsoDate(input.date)) return { ok: false, field: 'date', message: 'Pick a date.' }
  if (input.date > today) return { ok: false, field: 'date', message: 'Pick today or an earlier day.' }
  return { ok: true, value: { amountCents: cents, category: input.category, date: input.date } }
}
