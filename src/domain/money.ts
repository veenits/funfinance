/**
 * Money helpers. All amounts are stored integer minor units. Rounding happens only here, at the
 * display boundary. Default currency is USD (2 decimals) unless item 19's device currency choice
 * is passed in — that choice never converts the stored integer, only how it is displayed.
 */
import { DEFAULT_CURRENCY, decimalsFor, type CurrencyCode } from './currency'

export const MINUS = '−' // "−", required by the spec (not a hyphen)

/** Round to whole cents, half away from zero. Never returns -0. */
export function roundCents(x: number): number {
  const r = Math.sign(x) * Math.round(Math.abs(x))
  return r === 0 ? 0 : r
}

/** The stored integer in its currency's major unit: /100 for a 2-decimal currency, as-is for JPY/KRW. */
function majorAmount(absUnits: number, code: CurrencyCode): number {
  return decimalsFor(code) === 0 ? absUnits : absUnits / 100
}

function formatAmount(absUnits: number, code: CurrencyCode, decimals: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(majorAmount(absUnits, code))
}

/** Unsigned amount, e.g. "$1,234.50", "¥1,000", "$0.00". Input is rounded first. */
export function formatMoney(cents: number, currency: CurrencyCode = DEFAULT_CURRENCY): string {
  return formatAmount(Math.abs(roundCents(cents)), currency, decimalsFor(currency))
}

/**
 * Signed amount: "+$10.00", "−$20.00" (U+2212), "$0.00".
 * `compact` drops the fraction (rounded half away from zero to the whole major unit) for cells
 * under 400 px wide. In compact mode a value that rounds to zero still shows its sign from the
 * unrounded amount, e.g. "+$0" — colour always follows that amount, not the compact text.
 */
export function formatSigned(cents: number, opts: { compact?: boolean; currency?: CurrencyCode } = {}): string {
  const code = opts.currency ?? DEFAULT_CURRENCY
  const c = roundCents(cents)
  const decimals = decimalsFor(code)
  if (c === 0) return formatAmount(0, code, opts.compact ? 0 : decimals)
  const sign = c > 0 ? '+' : MINUS
  const abs = Math.abs(c)
  const unit = decimals === 0 ? 1 : 100
  const body = opts.compact
    ? formatAmount(Math.round(abs / unit) * unit, code, 0)
    : formatAmount(abs, code, decimals)
  return `${sign}${body}`
}

/** Screen-reader text. Says "dollars"/"cents" only for USD; a non-USD currency says its code instead. */
export function spokenSigned(cents: number, currency: CurrencyCode = DEFAULT_CURRENCY): string {
  const c = roundCents(cents)
  const abs = Math.abs(c)
  if (currency === 'USD') {
    const d = Math.floor(abs / 100)
    const r = abs % 100
    const words = `${d.toLocaleString('en-US')} dollars${r ? ` ${r} cents` : ''}`
    if (c === 0) return '0 dollars'
    return `${c > 0 ? 'plus' : 'minus'} ${words}`
  }
  const words = `${majorAmount(abs, currency).toLocaleString('en-US')} ${currency}`
  if (c === 0) return `0 ${currency}`
  return `${c > 0 ? 'plus' : 'minus'} ${words}`
}

/**
 * Parse user-typed amount to integer cents, string-based (no parseFloat × 100).
 * Accepts "12.40", "12", "$5", "1,234.50". Rejects "12,40", "1.234", "", "0", negatives.
 */
export function parseAmountCents(raw: string): number | null {
  let s = raw.trim()
  if (s.startsWith('$')) s = s.slice(1).trim()
  const grouped = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/
  const plain = /^\d+(\.\d{1,2})?$/
  if (!grouped.test(s) && !plain.test(s)) return null
  const [intPart, frac = ''] = s.replace(/,/g, '').split('.')
  const cents = Number(intPart) * 100 + Number(frac.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents) || cents <= 0) return null
  return cents
}
