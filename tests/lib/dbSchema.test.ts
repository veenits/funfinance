import { describe, expect, it } from 'vitest'
import { db } from '../../src/lib/db'

describe('dexie v3', () => {
  it('adds outbox and meta and keeps the transactions key', () => {
    expect(db.verno).toBe(3)
    expect(db.tables.map((table) => table.name).sort()).toEqual(['meta', 'outbox', 'transactions'])
    expect(db.table('transactions').schema.primKey.keyPath).toBe('id')
    expect(db.table('meta').schema.primKey.keyPath).toBe('accountId')
  })
})
