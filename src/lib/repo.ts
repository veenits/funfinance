import { validateTransaction } from '../domain'
import type { IsoDate, Transaction, TransactionInput, ValidationResult } from '../domain'
import { db } from './db'
import { syncDelete, syncRestore, syncRow } from './account'

/** All writes go through here; each one validates first and returns the validation result. */
export async function addTransaction(input: TransactionInput, today: IsoDate): Promise<ValidationResult> {
  const result = validateTransaction(input, today)
  if (!result.ok) return result
  const now = new Date().toISOString()
  const row: Transaction = { id: crypto.randomUUID(), ...result.value, createdAt: now, updatedAt: now }
  await db.transactions.add(row)
  void syncRow(row)
  // Ask the browser not to evict local data; harmless if refused or unsupported.
  void navigator.storage?.persist?.().catch(() => undefined)
  return result
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
  today: IsoDate,
): Promise<ValidationResult> {
  const result = validateTransaction(input, today)
  if (!result.ok) return result
  const current = await db.transactions.get(id)
  const updated = { ...result.value, createdAt: current?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() }
  await db.transactions.update(id, updated)
  const row = await db.transactions.get(id)
  if (row) void syncRow(row)
  return result
}

/** Item 5: returns the removed row so the caller can offer Undo. */
export async function deleteTransaction(id: string): Promise<Transaction | undefined> {
  const row = await db.transactions.get(id)
  if (row !== undefined) {
    const deleted = { ...row, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    await db.transactions.put(deleted)
    void syncDelete(deleted)
  }
  return row
}

/** Item 5: Undo puts a removed row back exactly as it was — same id, date, amount, timestamps. */
export async function restoreTransaction(row: Transaction): Promise<void> {
  const restored = { ...row, deletedAt: undefined, updatedAt: new Date().toISOString() }
  await db.transactions.put(restored)
  void syncRestore(restored)
}
