import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { addMonths, daysCounted, firstWeekday, isValidIsoDate, validateTransaction } from '../../src/domain'

const TODAY = '2026-11-15'

describe('validateTransaction', () => {
  it('accepts the F1 example', () => {
    expect(validateTransaction({ amount: '12.40', category: 'food', date: TODAY }, TODAY)).toEqual({
      ok: true, value: { amountCents: 1240, category: 'food', date: TODAY },
    })
  })
  it.each([
    [{ amount: '', category: 'food', date: TODAY }, 'amount'],
    [{ amount: '0', category: 'food', date: TODAY }, 'amount'],
    [{ amount: '12,40', category: 'food', date: TODAY }, 'amount'],
    [{ amount: '1000000', category: 'food', date: TODAY }, 'amount'],
    [{ amount: '5', category: 'coffee', date: TODAY }, 'category'],
    [{ amount: '5', category: 'food', date: '2026-02-30' }, 'date'],
    [{ amount: '5', category: 'food', date: '2026-11-16' }, 'date'],
  ])('rejects %j on %s', (input, field) => {
    const r = validateTransaction(input, TODAY)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.field).toBe(field)
  })
})

describe('dates', () => {
  it('daysCounted: past, current, future', () => {
    expect(daysCounted('2026-10', TODAY)).toBe(31)
    expect(daysCounted('2026-11', TODAY)).toBe(15)
    expect(daysCounted('2026-12', TODAY)).toBe(0)
  })
  it('addMonths crosses years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })
  it('firstWeekday', () => {
    expect(firstWeekday('2026-10')).toBe(4) // Thursday
    expect(firstWeekday('2026-11')).toBe(0) // Sunday
  })
  it('isValidIsoDate', () => {
    expect(isValidIsoDate('2028-02-29')).toBe(true)
    expect(isValidIsoDate('2026-02-29')).toBe(false)
    expect(isValidIsoDate('2026-13-01')).toBe(false)
  })
})

describe('domain purity', () => {
  it('imports nothing from React, Dexie, Express or Node', async () => {
    const { readdirSync, readFileSync } = await import('node:fs')
    const dir = fileURLToPath(new URL('../../src/domain/', import.meta.url))
    for (const f of readdirSync(dir)) {
      const src = readFileSync(dir + f, 'utf8')
      const imports = [...src.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1])
      for (const i of imports) expect(i, `${f} imports ${i}`).toMatch(/^\.\//)
    }
  })
})
