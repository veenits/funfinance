import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { configureSchema } from '../../src/lib/db'

const databaseNames: string[] = []

afterEach(async () => {
  await Promise.all(databaseNames.splice(0).map((name) => Dexie.delete(name)))
})

describe('Dexie account migration', () => {
  const seeded = {
    id: 'seeded-row',
    date: '2026-12-06',
    amountCents: 500,
    category: 'food',
    createdAt: '2026-12-06T10:00:00.000Z',
    updatedAt: '2026-12-06T10:00:00.000Z',
  }

  async function seedAndUpgrade(seedVersion: 1 | 2) {
    const name = `pocketpal-migration-${crypto.randomUUID()}`
    databaseNames.push(name)

    const legacy = new Dexie(name)
    legacy.version(1).stores({ transactions: 'id, date, category', budgets: 'category', coachMessages: 'id, createdAt', merchantPrefs: 'merchant' })
    if (seedVersion === 2) {
      legacy.version(2).stores({ transactions: 'id, date', budgets: null, coachMessages: null, merchantPrefs: null })
    }
    await legacy.open()
    await legacy.table('transactions').add(seeded)
    legacy.close()

    const upgraded = new Dexie(name)
    configureSchema(upgraded)
    await upgraded.open()
    await expect(upgraded.table('transactions').get(seeded.id)).resolves.toEqual(seeded)
    expect(upgraded.tables.map((table) => table.name)).toEqual(expect.arrayContaining(['transactions', 'meta', 'outbox']))
    upgraded.close()
  }

  it('keeps every v1 transaction when upgrading through v3', async () => {
    await seedAndUpgrade(1)
  })

  it('keeps every v2 transaction when v3 adds account stores', async () => {
    await seedAndUpgrade(2)
  })
})
