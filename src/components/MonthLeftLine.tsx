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
      className="text-balance px-4 pt-1 text-center text-base font-medium text-stone-700 dark:text-stone-300"
    >
      {text}
    </p>
  )
}
