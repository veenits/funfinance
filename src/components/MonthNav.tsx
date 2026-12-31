import { copy } from '../copy'
import { focusRing } from './ui'

export function MonthNav({
  label,
  isCurrentMonth,
  onPrevious,
  onNext,
  onToday,
}: {
  label: string
  isCurrentMonth: boolean
  onPrevious: () => void
  onNext: () => void
  onToday: () => void
}) {
  const btn = `inline-flex h-11 min-w-11 items-center justify-center rounded-full border border-stone-300 bg-white px-3 text-lg text-stone-800 transition hover:bg-stone-100 dark:border-stone-500 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700 ${focusRing}`
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" className={btn} onClick={onPrevious} aria-label={copy.nav.previous}>
        <span aria-hidden="true">‹</span>
      </button>
      <div className="min-w-0 text-center">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100" aria-live="polite">
          {label}
        </h2>
        {isCurrentMonth ? (
          <span className="block text-xs font-medium text-teal-800 dark:text-teal-300">{copy.todayMarker}</span>
        ) : (
          <button
            type="button"
            onClick={onToday}
            aria-label={copy.nav.today}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3 text-xs font-medium text-teal-800 transition hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950 ${focusRing}`}
          >
            {copy.nav.today}
          </button>
        )}
      </div>
      <button type="button" className={btn} onClick={onNext} aria-label={copy.nav.next}>
        <span aria-hidden="true">›</span>
      </button>
    </div>
  )
}
