import { formatMoney } from '../domain'
import type { MonthView } from '../domain'
import { copy } from '../copy'
import { readStoredCurrency } from '../domain/currency'

const TEXT = { green: 'text-emerald-800', red: 'text-rose-800', neutral: 'text-stone-700' } as const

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
      className={`rounded-2xl border border-stone-200 bg-white px-4 py-3 text-center text-xl font-semibold sm:text-2xl dark:border-stone-700 dark:bg-stone-900 ${TEXT[today.state]}`}
    >
      {text}
    </p>
  )
}
