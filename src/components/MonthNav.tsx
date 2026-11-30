import { copy } from '../copy'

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
  const btn =
    'inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-stone-300 bg-white px-3 text-stone-800 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700'
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" className={btn} onClick={onPrevious} aria-label={copy.nav.previous}>
        <span aria-hidden="true">‹</span>
      </button>
      <div className="min-w-0 text-center">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900" aria-live="polite">
          {label}
        </h2>
        {isCurrentMonth ? (
          <span className="mt-1 block text-xs font-medium text-teal-800">{copy.todayMarker}</span>
        ) : (
          <button
            type="button"
            onClick={onToday}
            aria-label={copy.nav.today}
            className="mt-1 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3 text-xs font-medium text-teal-800 transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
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
