import { describe, expect, it } from 'vitest'
import { spendByCategory } from '../../src/domain'
import { tx } from '../fixtures/base'

describe('item 9 — where it went', () => {
  it('lists spend categories largest first with share of month spend', () => {
    const rows = spendByCategory([tx('2026-11-03', 'Food', 30), tx('2026-11-04', 'Fun', 10)])
    expect(rows.map((r) => r.category)).toEqual(['food', 'fun'])
    expect(rows[0]).toMatchObject({ label: 'Food', amountCents: 3_000, sharePercent: 75 })
    expect(rows[1]).toMatchObject({ label: 'Fun', amountCents: 1_000, sharePercent: 25 })
  })
  it('breaks ties by the category list order', () => {
    const rows = spendByCategory([tx('2026-11-03', 'Fun', 10), tx('2026-11-04', 'Food', 10)])
    expect(rows.map((r) => r.category)).toEqual(['food', 'fun'])
    expect(rows.every((r) => r.sharePercent === 50)).toBe(true)
  })
  it('ignores income rows', () => {
    const rows = spendByCategory([tx('2026-11-01', 'Pay', 900), tx('2026-11-02', 'Food', 10)])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ category: 'food', sharePercent: 100 })
  })
  it('rounds share half away from zero and rows need not sum to 100', () => {
    const rows = spendByCategory([tx('2026-11-03', 'Food', 1), tx('2026-11-04', 'Fun', 7)])
    expect(rows.map((r) => r.sharePercent)).toEqual([88, 13]) // Fun 87.5, Food 12.5
  })
  it('returns no rows for a month with no spend', () => {
    expect(spendByCategory([])).toEqual([])
    expect(spendByCategory([tx('2026-11-01', 'Pay', 900)])).toEqual([])
  })
})
