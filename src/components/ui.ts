/**
 * Shared control styles. Every colour carries its own `dark:` variant, so dark mode never
 * depends on recolouring utility classes from a stylesheet. Controls are at least 44px tall.
 */
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-300'

export const card = 'rounded-2xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800'

export const heading = 'text-base font-semibold text-stone-900 dark:text-stone-100'

export const muted = 'text-stone-600 dark:text-stone-400'

export const label = 'text-sm font-medium text-stone-700 dark:text-stone-300'

export const errorText = 'text-sm text-rose-800 dark:text-rose-300'

const button = `inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium transition disabled:opacity-60 ${focusRing}`

export const btnPrimary = `${button} bg-stone-800 text-stone-50 hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white`

export const btnSecondary = `${button} border border-stone-300 text-stone-800 hover:bg-stone-100 dark:border-stone-500 dark:text-stone-100 dark:hover:bg-stone-700`

export const btnQuiet = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-medium text-stone-700 transition hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-700 ${focusRing}`

/** Inputs and selects. The border colour is added by the caller so an error state can replace it. */
export const fieldBase = `min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-base text-stone-900 dark:bg-stone-900 dark:text-stone-100 ${focusRing}`

export const fieldBorder = 'border-stone-400 dark:border-stone-500'

export const fieldBorderError = 'border-rose-600 dark:border-rose-400'

export const amountText = {
  green: 'text-emerald-800 dark:text-emerald-300',
  red: 'text-rose-800 dark:text-rose-300',
  neutral: 'text-stone-700 dark:text-stone-300',
  future: 'text-stone-700 dark:text-stone-300',
} as const
