import { directionOf } from './categories'
import { daysCounted, daysInMonth, firstWeekday, isoOf, monthKeyOf } from './dates'
import { roundCents } from './money'
import type { AllowanceSource, DayCell, DayDetail, DayState, IsoDate, MonthKey, MonthView, TodayLine, Transaction } from './types'

/**
 * The red/green rule (spec v2.2). Colour is decided on the ROUNDED cents,
 * so a value displayed as $0.00 is always neutral.
 */
export function stateOf(unroundedCents: number): Exclude<DayState, 'future'> {
  const c = roundCents(unroundedCents)
  if (c > 0) return 'green'
  if (c < 0) return 'red'
  return 'neutral'
}

/**
 * Build everything the calendar and header need for one month.
 * - A = month earned / D (all days in month). Income only feeds A, never its own day.
 * - Every day: value = A − that day's spend. A day after N stays 'future' (it does not open)
 *   and still carries the rounded value. With no spend, that is the same figure as Earned / day.
 * - Spent / day = month spent / N (0 when N = 0). Net / day = A − Spent / day.
 * - Future month (N = 0): every header value is 0, so each day value is −spend (usually $0.00).
 * - Transactions outside `mk` are ignored. A row dated after today still counts toward totals,
 *   but its day stays 'future'.
 *
 * Item 6 (current month with no income of its own only): A comes from last month's income as an
 * estimate, or there is no allowance at all — then elapsed days are neutral and show −spend
 * (never red or green), and "Left today" is hidden. `prevEarnedCents` is last month's income,
 * provided by the caller (the month query only loads this month's rows); never older months.
 */
export function computeMonth(
  txs: readonly Transaction[],
  mk: MonthKey,
  today: IsoDate,
  prevEarnedCents = 0,
): MonthView {
  const D = daysInMonth(mk)
  const N = daysCounted(mk, today)
  const spentByDay = new Array<number>(D + 1).fill(0)
  let earned = 0
  let spent = 0

  for (const t of txs) {
    if (monthKeyOf(t.date) !== mk) continue
    if (directionOf(t.category) === 'in') {
      earned += t.amountCents
    } else {
      spent += t.amountCents
      const day = Number(t.date.slice(8, 10))
      if (day >= 1 && day <= D) spentByDay[day] += t.amountCents
    }
  }

  // Item 6: only the current month can use the estimate or show the no-income prompt.
  let allowanceSource: AllowanceSource = 'real'
  let A = N === 0 ? 0 : earned / D
  if (mk === monthKeyOf(today) && earned === 0) {
    if (prevEarnedCents > 0) {
      A = prevEarnedCents / D
      allowanceSource = 'estimate'
    } else {
      A = 0
      allowanceSource = 'none'
    }
  }

  const spentPerDayRaw = N === 0 ? 0 : spent / N
  const netRaw = A - spentPerDayRaw

  // Item 2: only on the current month. Today's share is the same A as every other day;
  // state follows the rounded cents, so $0.00 is always neutral. Item 6 hides it in the prompt state.
  let todayLine: TodayLine | null = null
  if (mk === monthKeyOf(today) && allowanceSource !== 'none') {
    const left = A - spentByDay[Number(today.slice(8, 10))]
    todayLine = { leftCents: roundCents(left), state: stateOf(left) }
  }

  const days: DayCell[] = []
  for (let day = 1; day <= D; day++) {
    const s = spentByDay[day]
    const elapsed = day <= N
    // Prompt state: neutral grey always; a day shows its spend as a grey signed amount.
    const value = allowanceSource === 'none' ? -s : A - s
    days.push({
      date: isoOf(mk, day),
      day,
      spentCents: s,
      state: elapsed ? (allowanceSource === 'none' ? 'neutral' : stateOf(value)) : 'future',
      valueCents: roundCents(value),
    })
  }

  return {
    monthKey: mk,
    daysInMonth: D,
    daysCounted: N,
    firstWeekday: firstWeekday(mk),
    earnedCents: earned,
    spentCents: spent,
    allowance: A,
    allowanceSource,
    today: todayLine,
    header: {
      earnedPerDay: roundCents(A),
      spentPerDay: roundCents(spentPerDayRaw),
      netPerDay: roundCents(netRaw),
      netState: stateOf(netRaw),
    },
    days,
  }
}

/** Day detail panel (F5): that day's rows plus "Allowance $X · Spent $Y · <value>". */
export function dayDetail(txs: readonly Transaction[], date: IsoDate, view: MonthView): DayDetail {
  if (monthKeyOf(date) !== view.monthKey) throw new Error(`${date} is not in ${view.monthKey}`)
  const cell = view.days[Number(date.slice(8, 10)) - 1]
  const items = txs
    .filter((t) => t.date === date)
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
  return {
    date,
    items,
    allowanceCents: roundCents(view.allowance),
    spentCents: cell.spentCents,
    valueCents: cell.valueCents,
    state: cell.state,
  }
}
