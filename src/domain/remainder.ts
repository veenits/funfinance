import { roundCents } from './money'

/** Item 10: the "Left this month" line — what remains of this month's real income. */
export interface MonthRemainder {
  /** Rounded cents. Under zero shows the past-income line with no per-day figure. */
  leftCents: number
  /** left ÷ days left, rounded half away from zero; null when left is under $0.00. */
  perDayCents: number | null
}

/**
 * left = this month's real income − this month's real spend (never the estimate).
 * Days left counts today. null when the month has no real income (item 6's prompt
 * or the estimate shows instead, never this line).
 */
export function computeRemainder(
  incomeCents: number,
  spendCents: number,
  daysInMonth: number,
  todayDay: number,
): MonthRemainder | null {
  if (incomeCents <= 0) return null
  const leftCents = roundCents(incomeCents - spendCents)
  if (leftCents < 0) return { leftCents, perDayCents: null }
  const daysLeft = daysInMonth - todayDay + 1
  return { leftCents, perDayCents: roundCents((incomeCents - spendCents) / daysLeft) }
}
