import { validateTransaction } from '../domain'
import type { IsoDate, Transaction, TransactionInput, ValidationResult } from '../domain'
import { db } from './db'

/** All writes go through here; each one validates first and returns the validation result. */
export async function addTransaction(input: TransactionInput, today: IsoDate): Promise<ValidationResult> {
  const result = validateTransaction(input, today)
  if (!result.ok) return result
  const now = new Date().toISOString()
  const row: Transaction = { id: crypto.randomUUID(), ...result.value, createdAt: now, updatedAt: now }
  await db.transactions.add(row)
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
  await db.transactions.update(id, { ...result.value, updatedAt: new Date().toISOString() })
  return result
}

/** Item 5: returns the removed row so the caller can offer Undo. */
export async function deleteTransaction(id: string): Promise<Transaction | undefined> {
  const row = await db.transactions.get(id)
  if (row !== undefined) await db.transactions.delete(id)
  return row
}

/** Item 5: Undo puts a removed row back exactly as it was — same id, date, amount, timestamps. */
export async function restoreTransaction(row: Transaction): Promise<void> {
  await db.transactions.put(row)
}
