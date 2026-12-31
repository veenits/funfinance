import { formatMoney } from '../domain'
import type { MonthView } from '../domain'
import { copy } from '../copy'
import { readStoredCurrency } from '../domain/currency'
import { amountText } from './ui'

/** Item 2: the lead header line — what's left of today's share. Only rendered on the current month. */
export function TodayLine({ view }: { view: MonthView }) {
  const today = view.today
  if (!today) return null
  const amount = formatMoney(today.leftCents, readStoredCurrency())
  const text =
    today.state === 'green' ? copy.today.left(amount) : today.state === 'red' ? copy.today.past(amount) : copy.today.even
  return (
    <p
      role="status"
      data-testid="today-line"
      data-state={today.state}
      className={`text-balance px-4 pt-4 text-center text-xl font-semibold tracking-tight sm:text-2xl lg:text-xl ${amountText[today.state]}`}
    >
      {text}
    </p>
  )
}
