import Dexie, { type EntityTable } from 'dexie'
import type { Transaction } from '../domain'

/**
 * Local-only storage (IndexedDB, DB `pocketpal`). Nothing leaves this browser.
 * Schema v2 keeps one table; direction comes from the category, never stored.
 */
export const db = new Dexie('pocketpal') as Dexie & {
  transactions: EntityTable<Transaction, 'id'>
}

// v1 is kept so Dexie can upgrade from it.
db.version(1).stores({
  transactions: 'id, date, category',
  budgets: 'category',
  coachMessages: 'id, createdAt',
  merchantPrefs: 'merchant',
})

// v2: v1 rows used different categories and no v1 build was ever served, so they are cleared.
db.version(2)
  .stores({ transactions: 'id, date', budgets: null, coachMessages: null, merchantPrefs: null })
  .upgrade((tx) => tx.table('transactions').clear())
