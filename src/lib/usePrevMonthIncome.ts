import { useLiveQuery } from 'dexie-react-hooks'
import { addMonths, directionOf } from '../domain'
import type { MonthKey } from '../domain'
import { db } from './db'
import type { LocalTransaction } from './db'

export function sumPreviousMonthIncome(rows: LocalTransaction[]): number {
  return rows.reduce(
    (sum, t) => (!t.deletedAt && directionOf(t.category) === 'in' ? sum + t.amountCents : sum),
    0,
  )
}

/** Item 6: last month's income in cents, live. `undefined` while the first read is in flight. */
export function usePrevMonthIncome(mk: MonthKey): number | undefined {
  const prev = addMonths(mk, -1)
  return useLiveQuery(
    async () => {
      const rows = await db.transactions.where('date').between(`${prev}-01`, `${prev}-31`, true, true).toArray()
      return sumPreviousMonthIncome(rows)
    },
    [prev],
  )
}
