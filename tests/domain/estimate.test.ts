import { describe, expect, it } from 'vitest'
import { computeMonth, formatSigned } from '../../src/domain'
import { baseFixture, tx } from '../fixtures/base'

const NOV = '2026-11'
const TODAY = '2026-11-15'

describe('item 6 — rule 1: income this month keeps the v2.2 rules', () => {
  const v = computeMonth(baseFixture(), NOV, TODAY)
  it('stays real with no estimate word', () => {
    expect(v.allowanceSource).toBe('real')
    expect(v.allowance).toBe(3_000)
    expect(v.header.earnedPerDay).toBe(3_000)
    expect(v.today).not.toBeNull()
  })
})

describe('item 6 — rule 3: no income this month or last month', () => {
  const v = computeMonth([], NOV, TODAY)
  it('has no allowance and no "Left today"', () => {
    expect(v.allowanceSource).toBe('none')
    expect(v.allowance).toBe(0)
    expect(v.today).toBeNull()
    expect(v.header.earnedPerDay).toBe(0)
  })
  it('keeps elapsed days neutral grey at $0.00 and future days with no amount', () => {
    for (const d of [1, 8, 15]) {
      expect(v.days[d - 1].state).toBe('neutral')
      expect(v.days[d - 1].valueCents).toBe(0)
    }
    for (const d of [16, 30]) {
      expect(v.days[d - 1].state).toBe('future')
      expect(v.days[d - 1].valueCents).toBeNull()
    }
  })
  it('shows a spend day as a grey signed amount, never red', () => {
    const withSpend = computeMonth([tx('2026-11-15', 'Food', 5)], NOV, TODAY)
    expect(withSpend.days[14].state).toBe('neutral')
    expect(withSpend.days[14].valueCents).toBe(-500)
    expect(formatSigned(withSpend.days[14].valueCents ?? 0)).toBe('−$5.00')
  })
  it('never looks further back than the previous month', () => {
    // Income in September only: November still has no allowance.
    const v2 = computeMonth([tx('2026-09-10', 'Pay', 300)], NOV, TODAY)
    expect(v2.allowanceSource).toBe('none')
  })
})

describe('item 6 — rule 2: last month\'s income becomes this month\'s estimate', () => {
  // October's $300.00 income arrives as prevEarnedCents (the month query only loads November's rows).
  const v = computeMonth([tx('2026-11-15', 'Food', 5)], NOV, TODAY, 30_000)
  it('uses last month ÷ this month\'s D as the allowance', () => {
    expect(v.allowanceSource).toBe('estimate')
    expect(v.allowance).toBe(1_000) // 300 ÷ 30
    expect(v.header.earnedPerDay).toBe(1_000)
  })
  it('colours today against the estimate and keeps "Left today"', () => {
    expect(v.days[14].state).toBe('green') // $5.00 under the $10.00 estimate
    expect(v.days[14].valueCents).toBe(500)
    expect(v.today).toEqual({ leftCents: 500, state: 'green' })
  })
  it('keeps Spent / day as this month\'s spend ÷ N', () => {
    expect(v.header.spentPerDay).toBe(Math.round(500 / 15))
  })
  it('real income replaces the estimate, even when it is lower', () => {
    const v2 = computeMonth([tx('2026-11-10', 'Pay', 60)], NOV, TODAY, 30_000)
    expect(v2.allowanceSource).toBe('real')
    expect(v2.allowance).toBe(200) // 60 ÷ 30
    expect(v2.header.earnedPerDay).toBe(200)
  })
})

describe('item 6 — other months keep the v2.2 rules', () => {
  it('a past month with no income shows red spend days, never an estimate or prompt', () => {
    const v = computeMonth([tx('2026-10-05', 'Food', 10)], '2026-10', TODAY, 30_000)
    expect(v.allowanceSource).toBe('real')
    expect(v.days[4].state).toBe('red')
    expect(v.days[4].valueCents).toBe(-1_000)
  })
  it('a future month has no estimate either', () => {
    const v = computeMonth([], '2026-12', TODAY, 30_000)
    expect(v.allowanceSource).toBe('real')
    expect(v.allowance).toBe(0)
    expect(v.days.every((d) => d.state === 'future')).toBe(true)
  })
})
