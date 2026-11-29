import type { IsoDate, MonthKey } from './types'

/** Calendar maths on plain strings. All Date use is UTC, so DST never shifts a day. */

function parseMonth(mk: MonthKey): [number, number] {
  const m = /^(\d{4})-(\d{2})$/.exec(mk)
  if (!m) throw new Error(`Invalid month key: ${mk}`)
  return [Number(m[1]), Number(m[2])]
}

export function monthKeyOf(date: IsoDate): MonthKey {
  return date.slice(0, 7)
}

export function daysInMonth(mk: MonthKey): number {
  const [y, m] = parseMonth(mk)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/** 0 = Sunday … 6 = Saturday. */
export function firstWeekday(mk: MonthKey): number {
  const [y, m] = parseMonth(mk)
  return new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
}

export function addMonths(mk: MonthKey, n: number): MonthKey {
  const [y, m] = parseMonth(mk)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export function isoOf(mk: MonthKey, day: number): IsoDate {
  return `${mk}-${String(day).padStart(2, '0')}`
}

/** N: past month → D, current month → today's day number, future month → 0. */
export function daysCounted(mk: MonthKey, today: IsoDate): number {
  const tm = monthKeyOf(today)
  if (mk < tm) return daysInMonth(mk)
  if (mk > tm) return 0
  return Number(today.slice(8, 10))
}

/** True for a real calendar date in 'YYYY-MM-DD' form. */
export function isValidIsoDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return false
  const mo = Number(m[2])
  const d = Number(m[3])
  if (mo < 1 || mo > 12 || d < 1) return false
  return d <= daysInMonth(`${m[1]}-${m[2]}`)
}

/**
 * Local "today" from a clock reading. The ONLY place a Date from the device clock is read;
 * call it from the UI (e.g. a useToday hook) and pass the string into the domain.
 */
export function todayIso(now: Date): IsoDate {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
