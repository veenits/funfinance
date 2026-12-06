import { describe, expect, it } from 'vitest'
import { sumPreviousMonthIncome } from '../../src/lib/usePrevMonthIncome'
import { tx } from '../fixtures/base'

describe('previous month income', () => {
  it('ignores deleted income rows but counts active income rows', () => {
    const deleted = { ...tx('2026-11-03', 'Pay', 880), deletedAt: '2026-11-04T00:00:00.000Z' }
    const active = tx('2026-11-04', 'Side gig', 120)

    expect(sumPreviousMonthIncome([deleted, active])).toBe(12_000)
  })
})
