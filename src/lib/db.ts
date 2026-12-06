import Dexie, { type EntityTable } from 'dexie'
import type { Transaction } from '../domain'

/** Item 19: a transaction gains a soft-delete marker for the account sync tombstone. */
export type LocalTransaction = Transaction & { deletedAt?: string }

/** Item 19: once per signed-in account on this device (`architect-item-19-storage.md`, "Start empty"). */
export interface AccountChoiceRow {
  accountId: string
  choice: 'bring' | 'empty'
  /** Only set for `empty` — the ids present in IndexedDB at the tap. Never enters the outbox. */
  heldIds: string[]
  at: string
}

/** Item 19: ids pending `POST /api/transactions` while signed in — a row created/edited/deleted after the choice. */
export interface OutboxRow {
  id: string
  op: 'upsert' | 'delete'
  /** Only set for `delete` — the row no longer exists locally, so the tombstone to send is captured at enqueue time. */
  payload?: LocalTransaction
  at: string
}

/**
 * Local-only storage (IndexedDB, DB `pocketpal`). Nothing leaves this browser except through an
 * explicit account action (item 19). Schema v2 is the pre-account shape; direction comes from the
 * category, never stored.
 */
export type PocketPalDatabase = Dexie & {
  transactions: EntityTable<LocalTransaction, 'id'>
  meta: EntityTable<AccountChoiceRow, 'accountId'>
  outbox: EntityTable<OutboxRow, 'id'>
}

export function configureSchema(database: Dexie): void {
  // v1 is kept so Dexie can upgrade from it.
  database.version(1).stores({
    transactions: 'id, date, category',
    budgets: 'category',
    coachMessages: 'id, createdAt',
    merchantPrefs: 'merchant',
  })

  // v2 removes retired stores. Existing transactions are preserved for the v3 account upgrade.
  database.version(2).stores({ transactions: 'id, date', budgets: null, coachMessages: null, merchantPrefs: null })

  // v3 adds account stores. The transactions table is intentionally untouched: v2 rows survive.
  database.version(3).stores({ transactions: 'id, date', meta: 'accountId', outbox: 'id, at' })
}

export const db = new Dexie('pocketpal') as PocketPalDatabase
configureSchema(db)
