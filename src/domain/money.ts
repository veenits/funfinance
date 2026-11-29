/** Money helpers. All amounts are cents. Rounding happens only here, at the display boundary. */

export const MINUS = '−' // "−", required by the spec (not a hyphen)

/** Round to whole cents, half away from zero. Never returns -0. */
export function roundCents(x: number): number {
  const r = Math.sign(x) * Math.round(Math.abs(x))
  return r === 0 ? 0 : r
}

function dollars(absCents: number, withCents: boolean): string {
  const whole = Math.floor(absCents / 100).toLocaleString('en-US')
  if (!withCents) return `$${whole}`
  return `$${whole}.${String(absCents % 100).padStart(2, '0')}`
}

/** Unsigned amount, always 2 decimals: "$1,234.50", "$0.00". Input is rounded first. */
export function formatMoney(cents: number): string {
  return dollars(Math.abs(roundCents(cents)), true)
}

/**
 * Signed amount: "+$10.00", "−$20.00" (U+2212), "$0.00".
 * `compact` drops cents (rounded half away from zero to whole dollars) for cells under 400 px wide.
 * In compact mode a value that rounds to $0 still shows its sign from cents, e.g. "+$0" — colour
 * always follows the cents value, not the compact text.
 */
export function formatSigned(cents: number, opts: { compact?: boolean } = {}): string {
  const c = roundCents(cents)
  if (c === 0) return opts.compact ? '$0' : '$0.00'
  const sign = c > 0 ? '+' : MINUS
  const abs = Math.abs(c)
  const body = opts.compact ? dollars(roundCents(abs / 100) * 100, false) : dollars(abs, true)
  return `${sign}${body}`
}

/** Screen-reader text: "plus 10 dollars", "minus 20 dollars 50 cents", "0 dollars". */
export function spokenSigned(cents: number): string {
  const c = roundCents(cents)
  const abs = Math.abs(c)
  const d = Math.floor(abs / 100)
  const r = abs % 100
  const words = `${d.toLocaleString('en-US')} dollars${r ? ` ${r} cents` : ''}`
  if (c === 0) return '0 dollars'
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
