import { describe, expect, it } from 'vitest'
import { formatMoney, formatSigned, parseAmountCents, roundCents, spokenSigned } from '../../src/domain'

describe('roundCents', () => {
  it('rounds half away from zero and never returns -0', () => {
    expect(roundCents(0.5)).toBe(1)
    expect(roundCents(-0.5)).toBe(-1)
    expect(roundCents(1366.666)).toBe(1367)
    expect(Object.is(roundCents(-0.2), 0)).toBe(true)
  })
})

describe('formatting', () => {
  it('formatMoney', () => {
    expect(formatMoney(0)).toBe('$0.00')
    expect(formatMoney(123_450)).toBe('$1,234.50')
    expect(formatMoney(66.6667)).toBe('$0.67')
  })
  it('formatSigned', () => {
    expect(formatSigned(1000)).toBe('+$10.00')
    expect(formatSigned(-2000)).toBe('−$20.00')
    expect(formatSigned(0)).toBe('$0.00')
    expect(formatSigned(0.4)).toBe('$0.00') // never "+$0.00"
    expect(formatSigned(-0.4)).toBe('$0.00')
  })
  it('compact drops cents for narrow cells', () => {
    expect(formatSigned(-12_000, { compact: true })).toBe('−$120')
    expect(formatSigned(1050, { compact: true })).toBe('+$11')
    expect(formatSigned(0, { compact: true })).toBe('$0')
  })
  it('spokenSigned', () => {
    expect(spokenSigned(1000)).toBe('plus 10 dollars')
    expect(spokenSigned(-2050)).toBe('minus 20 dollars 50 cents')
    expect(spokenSigned(0)).toBe('0 dollars')
  })
  it('shows the same stored integer in USD, INR, and JPY', () => {
    expect(formatMoney(1000, 'USD')).toBe('$10.00')
    expect(formatMoney(1000, 'INR')).toBe('₹10.00')
    expect(formatMoney(1000, 'JPY')).toBe('¥1,000')
    expect(formatSigned(1000, { currency: 'KRW' })).toBe('+₩1,000')
    expect(spokenSigned(1000, 'INR')).toBe('plus 10 INR')
    expect(spokenSigned(1000, 'JPY')).not.toContain('dollar')
  })
})

describe('parseAmountCents', () => {
  it.each([
    ['12.40', 1240], ['12', 1200], ['$5', 500], ['1,234.50', 123_450], [' 0.1 ', 10], ['0.01', 1],
  ])('accepts %s', (raw, cents) => expect(parseAmountCents(raw)).toBe(cents))
  it.each(['12,40', '1.234', '', '0', '0.00', '-5', 'abc', '1,23'])('rejects %j', (raw) =>
    expect(parseAmountCents(raw)).toBeNull())
})
