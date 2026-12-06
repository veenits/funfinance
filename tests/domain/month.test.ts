import { describe, expect, it } from 'vitest'
import { computeMonth, dayDetail, formatMoney, formatSigned, stateOf } from '../../src/domain'
import type { MonthView } from '../../src/domain'
import { baseFixture, tx } from '../fixtures/base'

const NOV = '2026-11'
const TODAY = '2026-11-15'

const cell = (v: MonthView, day: number) => {
  const c = v.days[day - 1]
  return { state: c.state, text: c.valueCents === null ? null : formatSigned(c.valueCents) }
}
const header = (v: MonthView) => ({
  earned: formatMoney(v.header.earnedPerDay),
  spent: formatMoney(v.header.spentPerDay),
  net: formatSigned(v.header.netPerDay),
  netState: v.header.netState,
})

describe('F2 — base fixture calendar', () => {
  const v = computeMonth(baseFixture(), NOV, TODAY)
  it('has allowance $30.00 over 30 days', () => {
    expect(v.daysInMonth).toBe(30)
    expect(v.earnedCents).toBe(90_000)
    expect(v.spentCents).toBe(10_500)
    expect(formatMoney(v.allowance)).toBe('$30.00')
  })
  it('colours the worked days', () => {
    expect(cell(v, 3)).toEqual({ state: 'neutral', text: '$0.00' }) // exactly at the allowance
    expect(cell(v, 4)).toEqual({ state: 'red', text: '−$20.00' })
    expect(cell(v, 5)).toEqual({ state: 'green', text: '+$10.00' })
    expect(cell(v, 6)).toEqual({ state: 'green', text: '+$25.00' })
  })
  it('shows +$30.00 on elapsed days with no spending and the same allowance on future days', () => {
    for (const d of [1, 2, 7, 8, 9, 10, 11, 12, 13, 14, 15]) expect(cell(v, d)).toEqual({ state: 'green', text: '+$30.00' })
    for (let d = 16; d <= 30; d++) expect(cell(v, d)).toEqual({ state: 'future', text: '+$30.00' })
  })
  it('uses U+2212 for minus, never a hyphen', () => {
    expect(cell(v, 4).text?.startsWith('−')).toBe(true)
    expect(cell(v, 4).text).not.toContain('-')
  })
})

describe('F3 — header', () => {
  it('current month divides spend by days so far (N = 15)', () => {
    expect(header(computeMonth(baseFixture(), NOV, TODAY))).toEqual({
      earned: '$30.00', spent: '$7.00', net: '+$23.00', netState: 'green',
    })
  })
  it('past month divides spend by all days (N = 30, viewed 2026-12-01)', () => {
    const v = computeMonth(baseFixture(), NOV, '2026-12-01')
    expect(v.daysCounted).toBe(30)
    expect(header(v)).toEqual({ earned: '$30.00', spent: '$3.50', net: '+$26.50', netState: 'green' })
  })
})

describe('F4 — updates', () => {
  it('adding Shopping $100 on Nov 4', () => {
    const txs = [...baseFixture(), tx('2026-11-04', 'Shopping', 100)]
    const v = computeMonth(txs, NOV, TODAY)
    expect(cell(v, 4)).toEqual({ state: 'red', text: '−$120.00' })
    expect(header(v)).toMatchObject({ spent: '$13.67', net: '+$16.33', netState: 'green' })
  })
  it('then adding Side gig $60 on Nov 10 lifts every day', () => {
    const txs = [...baseFixture(), tx('2026-11-04', 'Shopping', 100), tx('2026-11-10', 'Side gig', 60)]
    const v = computeMonth(txs, NOV, TODAY)
    expect(header(v).earned).toBe('$32.00')
    expect(cell(v, 3)).toEqual({ state: 'green', text: '+$2.00' })
    expect(cell(v, 5)).toEqual({ state: 'green', text: '+$12.00' })
    expect(cell(v, 1)).toEqual({ state: 'green', text: '+$32.00' })
  })
})

describe('F5 — day detail', () => {
  it('Nov 3 lists 2 rows and the allowance line', () => {
    const txs = baseFixture()
    const d = dayDetail(txs, '2026-11-03', computeMonth(txs, NOV, TODAY))
    expect(d.items.map((t) => [t.category, t.amountCents])).toEqual([['pay', 88_000], ['food', 3_000]])
    expect(`Allowance ${formatMoney(d.allowanceCents)} · Spent ${formatMoney(d.spentCents)} · ${formatSigned(d.valueCents!)}`)
      .toBe('Allowance $30.00 · Spent $30.00 · $0.00')
    expect(d.state).toBe('neutral')
  })
  it('deleting Pay drops A to $0.67', () => {
    const txs = baseFixture().filter((t) => t.category !== 'pay')
    const v = computeMonth(txs, NOV, TODAY)
    expect(formatMoney(v.allowance)).toBe('$0.67')
    expect(cell(v, 3)).toEqual({ state: 'red', text: '−$29.33' })
    expect(cell(v, 1)).toEqual({ state: 'green', text: '+$0.67' })
  })
})

describe('F6 — month navigation and empty months', () => {
  it('October 2026 (past, no data): 31 days, starts Thursday, all $0.00 grey', () => {
    const v = computeMonth(baseFixture(), '2026-10', TODAY)
    expect(v.daysInMonth).toBe(31)
    expect(v.firstWeekday).toBe(4)
    for (let d = 1; d <= 31; d++) expect(cell(v, d)).toEqual({ state: 'neutral', text: '$0.00' })
    expect(header(v)).toEqual({ earned: '$0.00', spent: '$0.00', net: '$0.00', netState: 'neutral' })
  })
  it('December 2026 (future): every day future, header all $0.00', () => {
    const v = computeMonth(baseFixture(), '2026-12', TODAY)
    expect(v.daysCounted).toBe(0)
    for (let d = 1; d <= 31; d++) expect(cell(v, d)).toEqual({ state: 'future', text: '$0.00' })
    expect(header(v)).toEqual({ earned: '$0.00', spent: '$0.00', net: '$0.00', netState: 'neutral' })
  })
  it('current month with no spending at all: every elapsed day equals the allowance', () => {
    const v = computeMonth([tx('2026-11-01', 'Pay', 600)], NOV, TODAY)
    for (let d = 1; d <= 15; d++) expect(cell(v, d)).toEqual({ state: 'green', text: '+$20.00' })
    expect(header(v)).toEqual({ earned: '$20.00', spent: '$0.00', net: '+$20.00', netState: 'green' })
  })
})

describe('item 2 — left today line', () => {
  it('green: Pay $900 on day 1 and Food $12 today leaves $18.00', () => {
    const txs = [tx('2026-11-01', 'Pay', 900), tx('2026-11-15', 'Food', 12)]
    const v = computeMonth(txs, NOV, TODAY)
    expect(v.today).toEqual({ leftCents: 1_800, state: 'green' })
  })
  it('red: adding Fun $20 today puts it $2.00 past, from the same view', () => {
    const txs = [tx('2026-11-01', 'Pay', 900), tx('2026-11-15', 'Food', 12), tx('2026-11-15', 'Fun', 20)]
    const v = computeMonth(txs, NOV, TODAY)
    expect(v.today).toEqual({ leftCents: -2_00, state: 'red' })
  })
  it('neutral: spending exactly the share today is $0.00', () => {
    const txs = [tx('2026-11-01', 'Pay', 900), tx('2026-11-15', 'Food', 30)]
    const v = computeMonth(txs, NOV, TODAY)
    expect(v.today).toEqual({ leftCents: 0, state: 'neutral' })
  })
  it('income dated today lifts the share, never counts as spending', () => {
    const txs = [tx('2026-11-15', 'Pay', 900)]
    const v = computeMonth(txs, NOV, TODAY)
    expect(v.today).toEqual({ leftCents: 3_000, state: 'green' })
  })
  it('hidden on a past month and on a future month', () => {
    expect(computeMonth(baseFixture(), NOV, '2026-12-01').today).toBeNull()
    expect(computeMonth(baseFixture(), '2026-12', TODAY).today).toBeNull()
  })
  it('state follows the rounded cents: a fraction under the share is neutral', () => {
    // $100 over 31 days → share 322.58¢; spending $3.23 today leaves −0.42¢ → $0.00.
    const txs = [tx('2026-01-01', 'Pay', 100), tx('2026-01-15', 'Food', 3.23)]
    const v = computeMonth(txs, '2026-01', '2026-01-15')
    expect(v.today).toEqual({ leftCents: 0, state: 'neutral' })
  })
})

describe('month lengths', () => {
  const cases: [string, number, string][] = [
    ['2026-02', 28, '$10.00'], // 280 / 28
    ['2028-02', 29, '$10.00'], // leap year, 290 / 29
    ['2026-04', 30, '$10.00'],
    ['2026-01', 31, '$10.00'],
  ]
  for (const [mk, D, expected] of cases) {
    it(`${mk} has ${D} days and divides income by ${D}`, () => {
      const v = computeMonth([tx(`${mk}-15`, 'Pay', D * 10)], mk, '2030-01-01')
      expect(v.daysInMonth).toBe(D)
      expect(v.days).toHaveLength(D)
      expect(formatMoney(v.allowance)).toBe(expected)
      expect(v.daysCounted).toBe(D)
    })
  }
  it('$100 over 31 days rounds the allowance for display only', () => {
    const v = computeMonth([tx('2026-01-01', 'Pay', 100)], '2026-01', '2026-02-01')
    expect(formatMoney(v.allowance)).toBe('$3.23')
    expect(v.allowance).toBeCloseTo(322.58, 2)
  })
})

describe('spending above the allowance', () => {
  it('every day red and Net / day negative when spending outruns income', () => {
    const txs = [tx('2026-11-01', 'Pay', 300)] // A = $10
    for (let d = 1; d <= 15; d++) txs.push(tx(`2026-11-${String(d).padStart(2, '0')}`, 'Food', 25))
    const v = computeMonth(txs, NOV, TODAY)
    for (let d = 1; d <= 15; d++) expect(cell(v, d)).toEqual({ state: 'red', text: '−$15.00' })
    expect(header(v)).toEqual({ earned: '$10.00', spent: '$25.00', net: '−$15.00', netState: 'red' })
  })
  it('a current month with spending and no income is neutral on spend days (item 6 rule 3), red on a past month', () => {
    const v = computeMonth([tx('2026-11-02', 'Fun', 12.4)], NOV, TODAY)
    expect(cell(v, 2)).toEqual({ state: 'neutral', text: '−$12.40' })
    expect(cell(v, 1)).toEqual({ state: 'neutral', text: '$0.00' })
    const past = computeMonth([tx('2026-10-02', 'Fun', 12.4)], '2026-10', TODAY)
    expect(cell(past, 2)).toEqual({ state: 'red', text: '−$12.40' })
  })
})

describe('edge rules', () => {
  it('colour follows the rounded cents: +0.37¢ is grey $0.00', () => {
    expect(stateOf(0.37)).toBe('neutral')
    expect(stateOf(-0.49)).toBe('neutral')
    expect(stateOf(0.5)).toBe('green')
    expect(stateOf(-0.5)).toBe('red')
  })
  it('ignores rows from other months', () => {
    const v = computeMonth([...baseFixture(), tx('2026-10-31', 'Pay', 10_000)], NOV, TODAY)
    expect(formatMoney(v.allowance)).toBe('$30.00')
  })
  it('a row dated after today counts toward totals but its day stays future', () => {
    const v = computeMonth([...baseFixture(), tx('2026-11-20', 'Food', 15)], NOV, TODAY)
    expect(v.spentCents).toBe(12_000)
    expect(cell(v, 20)).toEqual({ state: 'future', text: '+$15.00' })
  })
})

describe('item 21 — upcoming days show the whole-month allowance', () => {
  const DEC = '2026-12'
  const DEC_TODAY = '2026-12-06'

  it('December, $400,000 income, no spend: every day is +$12,903.23, not the rest-of-month rate', () => {
    const v = computeMonth([tx('2026-12-01', 'Pay', 400_000)], DEC, DEC_TODAY)
    expect(v.header.earnedPerDay).toBe(1_290_323)
    expect(formatMoney(v.header.earnedPerDay)).toBe('$12,903.23')
    // $400,000 / 26 days left would be $15,384.62. Cells do not use that rate.
    expect(v.header.earnedPerDay).not.toBe(1_538_462)
    for (let d = 1; d <= 31; d++) {
      expect(v.days[d - 1].valueCents).toBe(1_290_323)
      expect(cell(v, d)).toEqual({ state: d <= 6 ? 'green' : 'future', text: '+$12,903.23' })
    }
  })

  it('a future day that already has a spend shows allowance minus that spend and stays future', () => {
    const v = computeMonth(
      [tx('2026-12-01', 'Pay', 400_000), tx('2026-12-20', 'Food', 100)],
      DEC,
      DEC_TODAY,
    )
    expect(cell(v, 20)).toEqual({ state: 'future', text: '+$12,803.23' })
    expect(cell(v, 6)).toEqual({ state: 'green', text: '+$12,903.23' })
  })

  it('a future day with no allowance shows $0.00', () => {
    const v = computeMonth([], DEC, DEC_TODAY)
    expect(v.allowanceSource).toBe('none')
    expect(cell(v, 7)).toEqual({ state: 'future', text: '$0.00' })
    expect(cell(v, 6)).toEqual({ state: 'neutral', text: '$0.00' })
  })
})
