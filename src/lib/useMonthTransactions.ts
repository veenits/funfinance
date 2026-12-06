import { useLiveQuery } from 'dexie-react-hooks'
import type { MonthKey, Transaction } from '../domain'
import { db } from './db'

/** Live rows for one month; `undefined` while the first read is in flight. Re-runs on every write. */
export function useMonthTransactions(mk: MonthKey): Transaction[] | undefined {
  return useLiveQuery(
    () => db.transactions.where('date').between(`${mk}-01`, `${mk}-31`, true, true).filter((row) => !row.deletedAt).toArray(),
    [mk],
  )
}
