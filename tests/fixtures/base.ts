import { CATEGORIES } from '../../src/domain'
import type { Category, Transaction } from '../../src/domain'

let seq = 0

/** tx('2026-11-03', 'Pay', 880) — label or id, whole or fractional dollars. */
export function tx(date: string, category: string, dollars: number): Transaction {
  const found = CATEGORIES.find((c) => c.label === category || c.id === category)
  if (!found) throw new Error(`Unknown category ${category}`)
  seq += 1
  const stamp = new Date(Date.UTC(2026, 0, 1, 0, 0, seq)).toISOString()
  return {
    id: `t${seq}`,
    date,
    amountCents: Math.round(dollars * 100),
    category: found.id as Category,
    createdAt: stamp,
    updatedAt: stamp,
  }
}

/** Spec base fixture: November 2026, D = 30, earned $900, A = $30.00, spent $105. */
export function baseFixture(): Transaction[] {
  return [
    tx('2026-11-03', 'Pay', 880),
    tx('2026-11-03', 'Food', 30),
    tx('2026-11-04', 'Groceries', 50),
    tx('2026-11-05', 'Gift', 20),
    tx('2026-11-05', 'Fun', 20),
    tx('2026-11-06', 'Transport', 5),
  ]
}
