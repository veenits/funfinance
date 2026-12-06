/**
 * Pocket Pal v2.1 shared data contract. See /Users/veenit/minimax/pocketpal-data-contract.md.
 * Pure module: no React, no Dexie, no Express. Web and mobile both import from here.
 */

export type IncomeCategory = 'pay' | 'sideGig' | 'gift' | 'otherIn'
export type SpendCategory =
  | 'food'
  | 'groceries'
  | 'transport'
  | 'homeBills'
  | 'shopping'
  | 'fun'
  | 'otherOut'
export type Category = IncomeCategory | SpendCategory
export type Direction = 'in' | 'out'

/** 'YYYY-MM-DD', the device's local calendar date. Never a timestamp. */
export type IsoDate = string
/** 'YYYY-MM' */
export type MonthKey = string

export interface Transaction {
  id: string
  date: IsoDate
  /** Positive integer cents, 1 … 99_999_999. Direction comes from the category, never from the sign. */
  amountCents: number
  category: Category
  /** ISO timestamps, for stable ordering in the day detail. */
  createdAt: string
  updatedAt: string
  deletedAt?: string
}

export type DayState = 'green' | 'red' | 'neutral' | 'future'

/** Item 6: where the allowance comes from. Only the current month can leave 'real'. */
export type AllowanceSource = 'real' | 'estimate' | 'none'

export interface DayCell {
  date: IsoDate
  day: number
  state: DayState
  /** That day's money out, integer cents. */
  spentCents: number
  /** roundCents(allowance − spentCents), including a future day (usually the full allowance). */
  valueCents: number | null
}

export interface MonthHeader {
  /** All rounded integer cents. */
  earnedPerDay: number
  spentPerDay: number
  netPerDay: number
  netState: Exclude<DayState, 'future'>
}

/** Item 2: today's share line. leftCents = roundCents(allowance − today's money out), signed. */
export interface TodayLine {
  leftCents: number
  state: Exclude<DayState, 'future'>
}

export interface MonthView {
  monthKey: MonthKey
  daysInMonth: number
  /** N: elapsed days counted. Past month = D, current month = today's day number, future month = 0. */
  daysCounted: number
  /** 0 = Sunday … 6 = Saturday, weekday of the 1st. */
  firstWeekday: number
  earnedCents: number
  spentCents: number
  /** A = earnedCents / daysInMonth, in cents, UNROUNDED. Display via roundCents. */
  allowance: number
  /** Item 6: 'estimate' when A comes from last month's income, 'none' when there is no allowance. */
  allowanceSource: AllowanceSource
  /** Today's share line; null on any month that is not today's month. */
  today: TodayLine | null
  header: MonthHeader
  /** Length = daysInMonth, day 1 first. */
  days: DayCell[]
}

export interface DayDetail {
  date: IsoDate
  /** That day's transactions, ordered by createdAt ascending. */
  items: Transaction[]
  allowanceCents: number
  spentCents: number
  /** Rounded day value. Set for a future day too; that day still does not open. */
  valueCents: number | null
  state: DayState
}
