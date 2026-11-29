import { copy } from '../copy'

export function MonthNav({
  label,
  onPrevious,
  onNext,
}: {
  label: string
  onPrevious: () => void
  onNext: () => void
}) {
  const btn =
    'inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-stone-300 bg-white px-3 text-stone-800 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700'
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" className={btn} onClick={onPrevious} aria-label={copy.nav.previous}>
        <span aria-hidden="true">‹</span>
      </button>
      <h2 className="text-lg font-semibold tracking-tight text-stone-900" aria-live="polite">
        {label}
      </h2>
      <button type="button" className={btn} onClick={onNext} aria-label={copy.nav.next}>
        <span aria-hidden="true">›</span>
      </button>
    </div>
  )
}
