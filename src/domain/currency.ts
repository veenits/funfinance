/** Item 19: the 20 currency choice, BIS Triennial Survey April 2025 ranking. Display only — never converts. */

export const CURRENCY_CODES = [
  'USD', 'EUR', 'JPY', 'GBP', 'CNY', 'CHF', 'AUD', 'CAD', 'HKD', 'SGD',
  'INR', 'KRW', 'SEK', 'MXN', 'NZD', 'NOK', 'TWD', 'BRL', 'PLN', 'ZAR',
] as const

export type CurrencyCode = (typeof CURRENCY_CODES)[number]

export const CURRENCY_NAMES: Record<CurrencyCode, string> = {
  USD: 'US dollar',
  EUR: 'Euro',
  JPY: 'Japanese yen',
  GBP: 'British pound',
  CNY: 'Chinese yuan',
  CHF: 'Swiss franc',
  AUD: 'Australian dollar',
  CAD: 'Canadian dollar',
  HKD: 'Hong Kong dollar',
  SGD: 'Singapore dollar',
  INR: 'Indian rupee',
  KRW: 'South Korean won',
  SEK: 'Swedish krona',
  MXN: 'Mexican peso',
  NZD: 'New Zealand dollar',
  NOK: 'Norwegian krone',
  TWD: 'Taiwan dollar',
  BRL: 'Brazilian real',
  PLN: 'Polish zloty',
  ZAR: 'South African rand',
}

const ZERO_DECIMAL = new Set<CurrencyCode>(['JPY', 'KRW'])

/** JPY and KRW show no decimal fraction; the other 18 show two. */
export function decimalsFor(code: CurrencyCode): 0 | 2 {
  return ZERO_DECIMAL.has(code) ? 0 : 2
}

export const DEFAULT_CURRENCY: CurrencyCode = 'USD'

const STORAGE_KEY = 'funfinance.currency'

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && (CURRENCY_CODES as readonly string[]).includes(value)
}

/** Device-only. Never uploaded with the account (PM decision 4, pass-check 10). */
export function readStoredCurrency(): CurrencyCode {
  if (typeof localStorage === 'undefined') return DEFAULT_CURRENCY
  const stored = localStorage.getItem(STORAGE_KEY)
  return isCurrencyCode(stored) ? stored : DEFAULT_CURRENCY
}

export function writeStoredCurrency(code: CurrencyCode): void {
  localStorage.setItem(STORAGE_KEY, code)
}
