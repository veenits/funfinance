import { describe, expect, it } from 'vitest'
import { computeRemainder } from '../../src/domain'

describe('item 10 — left this month', () => {
  it('matches the November fixture: $795.00 left, $49.69 a day (today the 15th, D = 30)', () => {
    expect(computeRemainder(90_000, 10_500, 30, 15)).toEqual({ leftCents: 79_500, perDayCents: 4_969 })
  })
  it('is hidden when the month has no real income', () => {
    expect(computeRemainder(0, 500, 30, 15)).toBeNull()
  })
  it('under $0.00 gives the past-income line with no per-day figure', () => {
    expect(computeRemainder(30_000, 35_000, 30, 15)).toEqual({ leftCents: -5_000, perDayCents: null })
  })
  it('counts today in the days left', () => {
    expect(computeRemainder(9_000, 0, 30, 30)).toEqual({ leftCents: 9_000, perDayCents: 9_000 })
  })
  it('rounds the per-day figure half away from zero', () => {
    expect(computeRemainder(105, 0, 30, 29)).toEqual({ leftCents: 105, perDayCents: 53 }) // 105 ÷ 2 = 52.5
  })
  it('uses the real income, not an estimate', () => {
    // $60 this month even when last month paid more: 60 ÷ days is the truth.
    expect(computeRemainder(6_000, 1_000, 30, 15)).toEqual({ leftCents: 5_000, perDayCents: 313 })
  })
})
