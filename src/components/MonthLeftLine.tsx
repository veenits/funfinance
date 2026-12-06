import { formatMoney } from '../domain'
import type { MonthRemainder } from '../domain'
import { copy } from '../copy'
import { readStoredCurrency } from '../domain/currency'

/** Item 10: second header line — what's left of this month's real income, per remaining day. */
export function MonthLeftLine({ remainder }: { remainder: MonthRemainder }) {
  const currency = readStoredCurrency()
  const text =
    remainder.perDayCents === null
      ? copy.monthLeft.past(formatMoney(Math.abs(remainder.leftCents), currency))
      : copy.monthLeft.left(formatMoney(remainder.leftCents, currency), formatMoney(remainder.perDayCents, currency))
  return (
    <p
      role="status"
      data-testid="month-left-line"
      className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-center text-base font-medium text-stone-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
    >
      {text}
    </p>
  )
}
